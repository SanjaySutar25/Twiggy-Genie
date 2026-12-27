"use client";
import { useEffect, useRef, useState } from "react";
import { api, streamChat } from "../lib/api";
import Browse from "./browse";
import ProfileFields, { EMPTY } from "./profile-fields";
import { getDishImage } from "../lib/images";
import { TwiggyGenieIcon, TwiggyGenieLogo } from "./logo";
import ProfilesPanel, { ActiveProfileBadge, ProfileAvatar, ProfilePhotoControl } from "./profiles";

/* ═══ ICONS ═══ */
const I = {
  Send: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>),
  Sparkle: () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/></svg>),
  Cart: () => (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>),
  MapPin: () => (<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>),
  Clock: () => (<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>),
  Plus: () => (<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>),
  Minus: () => (<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>),
  User: () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>),
  Home: () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>),
  LogOut: () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>),
  Refresh: () => (<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-5.1L1 10"/></svg>),
  Check: () => (<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>),
  Warning: () => (<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>),
  Bike: () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 0 0-1-1h-1"/><path d="M15 6l-3 7-4.5-2.5-1.5-6.5"/><path d="M15 6h3l-1.5 5H12l-.5-3H9"/></svg>),
  Bell: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>),
  Spin: () => (<svg className="tw-spin" style={{ display:"inline-block" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" strokeOpacity=".25"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>),
};

const SUGGESTED = [
  { icon:"🌶️", text:"Spicy vegetarian food under ₹300" },
  { icon:"🍛",  text:"Chicken biryani for two" },
  { icon:"🫧",  text:"Jain-friendly meals nearby" },
  { icon:"🥗",  text:"Something healthy under ₹250" },
];

const ORDER_STEPS = [
  { key:"PLACED",           label:"Placed"    },
  { key:"ACCEPTED",         label:"Accepted"  },
  { key:"PREPARING",        label:"Cooking"   },
  { key:"OUT_FOR_DELIVERY", label:"On way"    },
  { key:"DELIVERED",        label:"Delivered" },
];

/* ══════════════════════════════════════════════════════
   AUTH SCREEN
   • Default view: Sign In (mode="login")
   • Split-screen on ≥768 px: food photography left, form right
   • Animated background on mobile (glass card)
   • Password show/hide, loading state, error display
══════════════════════════════════════════════════════ */
function AuthScreen({ mode, setMode, creds, setCreds, profile, setProfile, onSubmit, notice, busy }) {
  const [showPw, setShowPw] = useState(false);

  /* Floating food particles for the mobile glass view */
  const particles = [
    ["🍛",8,0,14],["🌶️",22,3,18],["🍜",38,6,16],
    ["🥗",54,1,20],["🍱",68,4,15],["🍮",84,8,17],
    ["🍚",14,10,16],["🫔",60,12,18],["🍲",76,9,14],
  ];

  const eyeOff = (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
  const eyeOn = (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  );

  const formContent = (
    <form onSubmit={onSubmit} style={{ display:"flex", flexDirection:"column", gap:16 }}>

      <div>
        <label style={{ display:"block", fontSize:11, fontWeight:600, marginBottom:5,
          textTransform:"uppercase", letterSpacing:".07em",
          color: mode === "login" ? "#777" : "rgba(255,255,255,.55)" }}>
          Email
        </label>
        <input
          className={mode === "login" ? undefined : "auth-input"}
          type="email" required autoComplete="email" disabled={busy}
          placeholder="you@example.com"
          value={creds.email}
          onChange={(e) => setCreds({ ...creds, email:e.target.value })}
          aria-label="Email"
          style={mode === "login" ? {} : undefined}
        />
      </div>

      <div>
        <label style={{ display:"block", fontSize:11, fontWeight:600, marginBottom:5,
          textTransform:"uppercase", letterSpacing:".07em",
          color: mode === "login" ? "#777" : "rgba(255,255,255,.55)" }}>
          Password
        </label>
        <div style={{ position:"relative" }}>
          <input
            className={mode === "login" ? undefined : "auth-input"}
            type={showPw ? "text" : "password"} required minLength={8} disabled={busy}
            placeholder={mode === "register" ? "Min. 8 characters" : "Your password"}
            value={creds.password}
            onChange={(e) => setCreds({ ...creds, password:e.target.value })}
            aria-label="Password"
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            style={mode === "login" ? { paddingRight:48 } : { paddingRight:48 }}
          />
          <button type="button" onClick={() => setShowPw(!showPw)}
            aria-label={showPw ? "Hide password" : "Show password"}
            style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)",
              background:"none", border:"none", cursor:"pointer", padding:4,
              color: mode === "login" ? "#AAAAAA" : "rgba(255,255,255,.5)",
              display:"flex", alignItems:"center" }}>
            {showPw ? eyeOff : eyeOn}
          </button>
        </div>
      </div>

      {mode === "register" && (
        <div style={{ borderTop:`1px solid ${mode === "login" ? "#ECEAE6" : "rgba(255,255,255,.12)"}`,
          paddingTop:14 }}>
          <p style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:".07em",
            marginBottom:12, color: mode === "login" ? "#777" : "rgba(255,255,255,.45)" }}>
            Your Food Preferences
          </p>
          <div className={mode === "login" ? undefined : "auth-profile-fields"}>
            <ProfileFields value={profile} onChange={setProfile} compact />
          </div>
        </div>
      )}

      {notice && (
        <div role={busy ? "status" : "alert"}
          className={mode === "login" || busy ? undefined : "auth-error"}
          style={mode === "login" ? { display:"flex", gap:8, alignItems:"flex-start",
            background: busy ? "#FFF8E1" : "#FDECEA",
            border: busy ? "1px solid rgba(230,126,34,.25)" : "1px solid rgba(217,48,37,.2)",
            borderRadius:10, padding:"10px 12px", fontSize:12,
            color: busy ? "#9A5B00" : "#D93025" }
            : busy ? { display:"flex", gap:8, alignItems:"flex-start",
              background:"rgba(255,248,225,.14)", border:"1px solid rgba(255,220,140,.35)",
              borderRadius:10, padding:"10px 12px", fontSize:12, color:"#FFE5A3" } : undefined}>
          {busy ? <div className="auth-spinner" style={mode === "login" ? { width:14, height:14, borderColor:"rgba(154,91,0,.25)", borderTopColor:"#9A5B00" } : { width:14, height:14 }} /> : <I.Warning />}
          <span>{notice}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className={mode === "login" ? "tw-btn" : "auth-btn"}
        style={mode === "login" ? { width:"100%", padding:"13px 0", fontSize:15 } : undefined}
      >
        {busy ? (
          <><div className="auth-spinner" />{mode === "register" ? "Creating account…" : "Signing in…"}</>
        ) : (
          mode === "register" ? "Create Account →" : "Sign In →"
        )}
      </button>
    </form>
  );

  /* ── Sign-in: split-screen layout ── */
  if (mode === "login") {
    return (
      <div className="auth-split">

        {/* Left — food photography + branding (≥768px) */}
        <div className="auth-split-left">
          <img
            src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1400&q=80"
            alt=""
            loading="eager"
            style={{ position:"absolute", inset:0, width:"100%", height:"100%",
              objectFit:"cover", animation:"auth-ken-burns 24s ease-in-out infinite alternate" }}
          />
          <div style={{ position:"absolute", inset:0,
            background:"linear-gradient(160deg,rgba(10,4,0,.82) 0%,rgba(30,10,0,.72) 50%,rgba(60,20,0,.55) 100%)" }} />

          {/* Logo */}
          <div style={{ position:"relative" }}>
            <TwiggyGenieLogo size={40} dark />
          </div>

          {/* Copy */}
          <div style={{ position:"relative" }}>
            <h1 style={{ fontSize:40, fontWeight:800, color:"#fff", lineHeight:1.15,
              letterSpacing:"-0.02em", marginBottom:14 }}>
              Your cravings,<br/>our intelligence.
            </h1>
            <p style={{ fontSize:15, lineHeight:1.65, color:"rgba(255,255,255,.8)", maxWidth:360 }}>
              Discover delicious meals and order effortlessly with your personal AI food assistant.
            </p>

            {/* Suggested prompts */}
            <div style={{ marginTop:24, display:"flex", flexDirection:"column", gap:9 }}>
              {SUGGESTED.slice(0,3).map((s) => (
                <div key={s.text} style={{ display:"flex", alignItems:"center", gap:10,
                  background:"rgba(255,255,255,.10)", backdropFilter:"blur(6px)",
                  borderRadius:10, padding:"9px 14px", fontSize:13, width:"fit-content",
                  border:"1px solid rgba(255,255,255,.08)" }}>
                  <span style={{ fontSize:16 }}>{s.icon}</span>
                  <span style={{ color:"rgba(255,255,255,.85)" }}>"{s.text}"</span>
                </div>
              ))}
            </div>
          </div>

          <p style={{ position:"relative", fontSize:11, color:"rgba(255,255,255,.35)" }}>
            Nothing is ordered until you confirm.
          </p>
        </div>

        {/* Right — clean white card */}
        <div className="auth-split-right">
          <div style={{ width:"100%", maxWidth:420 }}>

            {/* Mobile-only logo (hidden on desktop via .auth-split-left showing) */}
            <div className="auth-mobile-logo" style={{ marginBottom:28 }}>
              <TwiggyGenieLogo size={36} dark={false} />
            </div>

            <div className="signin-card">
              <div style={{ marginBottom:24 }}>
                <h2 style={{ fontSize:24, fontWeight:800, color:"#202124", letterSpacing:"-0.02em" }}>
                  Welcome back
                </h2>
                <p style={{ fontSize:13, color:"#777", marginTop:5 }}>
                  Sign in to continue ordering with Genie
                </p>
              </div>

              {formContent}

              <div style={{ textAlign:"center", marginTop:20 }}>
                <span style={{ fontSize:13, color:"#777" }}>Don't have an account?&nbsp;</span>
                <button type="button"
                  disabled={busy}
                  onClick={() => setMode("register")}
                  style={{ background:"none", border:"none", fontSize:13, fontWeight:600,
                    color:"#FF6B35", cursor:"pointer", textDecoration:"underline",
                    textUnderlineOffset:3 }}>
                  Create account
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── Register: animated full-screen glass card ── */
  return (
    <div className="auth-page">
      <div className="auth-bg">
        <img src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1600&q=75"
          alt="" loading="eager" fetchPriority="high" />
        <div className="auth-bg-overlay" />
      </div>

      <div className="auth-particles" aria-hidden="true">
        {particles.map(([emoji, left, delay, dur], i) => (
          <span key={i} className="auth-particle"
            style={{ left:`${left}%`, animationDelay:`${delay}s`, animationDuration:`${dur}s` }}>
            {emoji}
          </span>
        ))}
      </div>

      <div className="auth-card">
        {/* Logo */}
        <div style={{ marginBottom:24 }}>
          <TwiggyGenieLogo size={40} dark />
        </div>

        <div style={{ marginBottom:20 }}>
          <h1 style={{ fontSize:24, fontWeight:800, color:"#fff",
            letterSpacing:"-0.02em", lineHeight:1.2 }}>
            Create your account
          </h1>
          <p style={{ fontSize:13, color:"rgba(255,255,255,.55)", marginTop:5 }}>
            Set your preferences so Genie can personalise your orders
          </p>
        </div>

        {formContent}

        <div style={{ textAlign:"center", marginTop:20 }}>
          <span style={{ fontSize:13, color:"rgba(255,255,255,.5)" }}>Already have an account?&nbsp;</span>
          <button type="button"
            disabled={busy}
            onClick={() => setMode("login")}
            style={{ background:"none", border:"none", fontSize:13, fontWeight:600,
              color:"#E8855F", cursor:"pointer", textDecoration:"underline",
              textUnderlineOffset:3 }}>
            Sign in
          </button>
        </div>

        <div style={{ display:"flex", flexWrap:"wrap", gap:7, marginTop:22, justifyContent:"center" }}>
          {["🤖 AI ordering","🥗 Diet-aware","⚡ Fast delivery","🔒 Secure"].map((f) => (
            <span key={f} className="auth-feature-pill">{f}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
/* ══════════════════════════════════════════════════════
   TOOL CALL ROW
══════════════════════════════════════════════════════ */
function ToolCall({ t }) {
  const [open, setOpen] = useState(false);
  const done = !!t.result;
  const blocked = done && t.result?.error;
  return (
    <div style={{ borderRadius:8, border:"1px solid", fontSize:11, overflow:"hidden",
      borderColor: blocked ? "rgba(217,48,37,.3)" : done ? "rgba(35,155,112,.3)" : "#ECEAE6",
      background:   blocked ? "#FDECEA" : done ? "#E6F4EF" : "#FAF9F6" }}>
      <button onClick={() => setOpen(!open)}
        style={{ width:"100%", display:"flex", alignItems:"center", gap:8, padding:"6px 10px",
          background:"none", border:"none", fontSize:11, fontWeight:600, textAlign:"left", cursor:"pointer" }}>
        {!done ? <I.Spin /> : blocked ? <span style={{ color:"#D93025" }}>✗</span> : <span style={{ color:"#239B70" }}>✓</span>}
        <span style={{ flex:1, color:"#555", fontFamily:"monospace" }}>{t.name.replace(/_/g," ")}</span>
        <span style={{ color:"#AAAAAA" }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <pre style={{ padding:"0 10px 8px", fontSize:9.5, color:"#777", overflow:"auto",
          maxHeight:120, whiteSpace:"pre-wrap", fontFamily:"monospace" }}>
          {JSON.stringify({ args:t.args, result:t.result }, null, 2)}
        </pre>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   GENIE CHAT PANEL
   Uses .genie-panel CSS class for proper height layout.
══════════════════════════════════════════════════════ */
function GeniePanel({ messages, busy, text, setText, onSend, onNewChat, trace, activeProfile }) {
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block:"nearest" }); }, [messages]);
  const empty = messages.length === 0;

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (text.trim() && !busy) onSend(text);
    }
  };

  return (
    <div className="genie-panel">
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
        padding:"14px 20px", borderBottom:"1px solid #ECEAE6", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ position:"relative", flexShrink:0 }}>
            <TwiggyGenieIcon size={38} />
            <span style={{ position:"absolute", bottom:0, right:0, width:10, height:10,
              background:"#239B70", border:"2px solid #fff", borderRadius:"50%" }} />
          </div>
          <div>
            <p style={{ fontWeight:700, fontSize:14, lineHeight:1.2 }}>Genie</p>
            <p style={{ fontSize:10, color:"#239B70", fontWeight:600 }}>Online · your AI food assistant</p>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", justifyContent:"flex-end" }}>
          {activeProfile && (
            <div
              title={`Genie is ordering for ${activeProfile.profile_name} (${activeProfile.diet})`}
              style={{
                display:"flex", alignItems:"center", gap:6,
                background:"#FFF0EB", border:"1px solid rgba(255,107,53,.25)",
                borderRadius:99, padding:"3px 10px 3px 4px", maxWidth:190,
              }}
            >
              <ProfileAvatar name={activeProfile.profile_name} photoUrl={activeProfile.photo_url} size={22} active />
              <span style={{
                fontSize:11, fontWeight:600, color:"#202124",
                whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis",
              }}>
                {activeProfile.profile_name} · {activeProfile.diet}
              </span>
            </div>
          )}
          <button onClick={onNewChat} disabled={busy} className="tw-btn-ghost" style={{ fontSize:12 }}>
            <I.Refresh /> New chat
          </button>
        </div>
      </div>

      {/* Messages — this div scrolls */}
      <div className="genie-messages" aria-live="polite">
        {empty ? (
          <div className="fade-in" style={{ flex:1, display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center", textAlign:"center", gap:16, padding:12, minHeight:200 }}>
            <TwiggyGenieIcon size={64} />
            <div>
              <p style={{ fontWeight:700, fontSize:16 }}>Hi, I'm Genie</p>
              <p style={{ fontSize:13, color:"#777", marginTop:4 }}>Tell me what you feel like eating — I'll handle the rest.</p>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8, width:"100%", maxWidth:340 }}>
              {SUGGESTED.map((s) => (
                <button key={s.text} onClick={() => onSend(s.text)}
                  style={{ display:"flex", alignItems:"center", gap:12, textAlign:"left",
                    background:"#FAF9F6", border:"1px solid #ECEAE6", borderRadius:12,
                    padding:"10px 14px", fontSize:13, color:"#555", cursor:"pointer", width:"100%", transition:"all .15s" }}
                  onMouseEnter={(e)=>{ e.currentTarget.style.borderColor="rgba(255,107,53,.5)"; e.currentTarget.style.background="#FFF0EB"; }}
                  onMouseLeave={(e)=>{ e.currentTarget.style.borderColor="#ECEAE6"; e.currentTarget.style.background="#FAF9F6"; }}>
                  <span style={{ fontSize:16 }}>{s.icon}</span>
                  <span>{s.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className="fade-in" style={{ display:"flex",
              justifyContent:m.role === "you" ? "flex-end" : "flex-start",
              alignItems:"flex-end", gap:8 }}>
              {m.role === "genie" && (
                <TwiggyGenieIcon size={28} />
              )}
              <div className={m.role === "you" ? "bubble-user" : "bubble-genie"}>
                {m.text
                  ? <span style={{ whiteSpace:"pre-wrap" }}>{m.text}</span>
                  : <span style={{ display:"flex", gap:5, padding:"2px 0" }}>
                      <span className="typing-dot"/><span className="typing-dot"/><span className="typing-dot"/>
                    </span>}
              </div>
            </div>
          ))
        )}
        <div ref={end} />
      </div>

      {/* Tool trace — collapsible, doesn't push input off screen */}
      {trace.length > 0 && (
        <details className="genie-trace">
          <summary style={{ padding:"8px 20px", fontSize:11, color:"#AAAAAA", cursor:"pointer", userSelect:"none" }}>
            ⚙ {trace.length} tool call{trace.length !== 1 ? "s" : ""} · click to inspect
          </summary>
          <div style={{ padding:"0 20px 12px", display:"flex", flexDirection:"column", gap:6 }}>
            {trace.map((t, i) => <ToolCall key={i} t={t} />)}
          </div>
        </details>
      )}

      {/* Input — always at bottom, never clipped */}
      <form className="genie-input"
        onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) onSend(text); }}>
        <input
          aria-label="Message Genie"
          placeholder="What would you like to eat?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          style={{ flex:1, borderRadius:12, minWidth:0 }}
        />
        <button type="submit" disabled={busy || !text.trim()}
          style={{ width:44, height:44, borderRadius:12, border:"none", flexShrink:0,
            display:"flex", alignItems:"center", justifyContent:"center",
            background: busy || !text.trim() ? "#DDDDDD" : "#FF6B35",
            color:"#fff", cursor: busy || !text.trim() ? "not-allowed" : "pointer",
            boxShadow: busy || !text.trim() ? "none" : "0 2px 8px rgba(255,107,53,.4)",
            transition:"all .15s" }}>
          {busy ? <I.Spin /> : <I.Send />}
        </button>
      </form>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   CART THUMBNAIL
══════════════════════════════════════════════════════ */
function CartThumb({ name }) {
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState(false);
  const src = getDishImage(name);
  return (
    <div style={{ width:44, height:44, borderRadius:9, overflow:"hidden", flexShrink:0, position:"relative" }}>
      {!loaded && <div className="img-placeholder" style={{ position:"absolute", inset:0 }} />}
      <img src={err ? "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=200&q=80" : src}
        alt={name} style={{ width:"100%", height:"100%", objectFit:"cover", display:"block",
          opacity: loaded ? 1 : 0, transition:"opacity .3s" }}
        onLoad={() => setLoaded(true)}
        onError={() => { setErr(true); setLoaded(true); }} />
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   CART PANEL
══════════════════════════════════════════════════════ */
function CartPanel({ cart, preview, order, busy, notice, onAdd, onPreview, onConfirm, onCancel }) {
  const items = cart?.items || [];
  const itemCount = items.length;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
      {notice && (
        <div className="fade-in" style={{ display:"flex", gap:8, alignItems:"flex-start",
          background:"#FDECEA", border:"1px solid rgba(217,48,37,.2)", borderRadius:12,
          padding:"10px 12px", fontSize:12, color:"#D93025" }}>
          <I.Warning /><span>{notice}</span>
        </div>
      )}

      <div className="tw-card" style={{ padding:16, display:"flex", flexDirection:"column", gap:12 }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <h3 style={{ fontWeight:700, fontSize:15 }}>Your Cart</h3>
          {itemCount > 0 && <span className="tw-badge tw-badge-orange">{itemCount} item{itemCount !== 1 ? "s" : ""}</span>}
        </div>

        {cart?.restaurant_name && (
          <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:"#777",
            background:"#FAF9F6", borderRadius:9, padding:"7px 10px" }}>
            <I.MapPin />
            <span style={{ fontWeight:600, flex:1, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
              {cart.restaurant_name}
            </span>
            {cart.eta_minutes && (
              <span style={{ display:"flex", alignItems:"center", gap:4, flexShrink:0 }}>
                <I.Clock />~{cart.eta_minutes} min
              </span>
            )}
          </div>
        )}

        {itemCount === 0 ? (
          <div style={{ textAlign:"center", padding:"20px 0" }}>
            <p style={{ fontSize:26, marginBottom:6 }}>🛒</p>
            <p style={{ fontSize:13, color:"#777" }}>Your cart is empty</p>
            <p style={{ fontSize:11.5, color:"#AAAAAA", marginTop:3 }}>Ask Genie or browse restaurants</p>
          </div>
        ) : (
          <div>
            {items.map((item) => (
              <div key={item.dish_id} style={{ display:"flex", alignItems:"center", gap:10,
                padding:"9px 0", borderBottom:"1px solid #F5F4F1" }}>
                <CartThumb name={item.name} />
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:13, fontWeight:600, whiteSpace:"nowrap",
                    overflow:"hidden", textOverflow:"ellipsis" }}>{item.name}</p>
                  <p style={{ fontSize:11, color:"#777" }}>₹{item.unit_price ?? Math.round(item.line_total / item.quantity)} each</p>
                  {item.blocked_because?.length > 0 && (
                    <p style={{ fontSize:10.5, color:"#D93025" }}>{item.blocked_because.join(", ")}</p>
                  )}
                </div>
                {/* Qty controls */}
                <div style={{ display:"flex", alignItems:"center", gap:5, flexShrink:0 }}>
                  <button onClick={() => onAdd(item.dish_id, item.quantity - 1)}
                    aria-label={`Remove one ${item.name}`}
                    style={{ width:26, height:26, borderRadius:7, border:"1px solid #ECEAE6",
                      background:"#fff", display:"flex", alignItems:"center", justifyContent:"center", padding:0, cursor:"pointer" }}>
                    <I.Minus />
                  </button>
                  <span style={{ width:22, textAlign:"center", fontSize:13, fontWeight:700 }}>{item.quantity}</span>
                  <button onClick={() => onAdd(item.dish_id, item.quantity + 1)}
                    aria-label={`Add one more ${item.name}`}
                    style={{ width:26, height:26, borderRadius:7, border:"1px solid #ECEAE6",
                      background:"#fff", display:"flex", alignItems:"center", justifyContent:"center", padding:0, cursor:"pointer" }}>
                    <I.Plus />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {cart?.warnings?.map((w) => (
          <div key={w} style={{ display:"flex", gap:6, fontSize:11.5, color:"#FF6B35",
            background:"#FFF0EB", borderRadius:9, padding:"8px 10px" }}>
            <I.Warning /><span>{w}</span>
          </div>
        ))}

        {itemCount > 0 && (
          <div style={{ borderTop:"1px solid #ECEAE6", paddingTop:10, display:"flex", flexDirection:"column", gap:5 }}>
            <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"#777" }}>
              <span>Subtotal</span><span>₹{cart.total}</span>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"#777" }}>
              <span style={{ display:"flex", alignItems:"center", gap:4 }}><I.Bike /> Delivery</span>
              <span style={{ color:"#239B70", fontWeight:600 }}>Free</span>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", fontWeight:700, fontSize:15,
              borderTop:"1px solid #ECEAE6", marginTop:4, paddingTop:8 }}>
              <span>Total</span><span style={{ color:"#FF6B35" }}>₹{cart.total}</span>
            </div>
          </div>
        )}

        {preview ? (
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ background:"#FAF9F6", border:"1px solid #ECEAE6", borderRadius:12, padding:12, fontSize:12 }}>
              <div style={{ display:"flex", gap:6, alignItems:"flex-start", color:"#777",
                marginBottom: preview.needs_extra_confirmation ? 8 : 0 }}>
                <I.MapPin /><span>{preview.address || "No address saved — add one in Profile"}</span>
              </div>
              {preview.needs_extra_confirmation && (
                <div style={{ display:"flex", gap:6, alignItems:"flex-start", color:"#FF6B35",
                  background:"#FFF0EB", borderRadius:8, padding:"6px 8px" }}>
                  <I.Warning /><span>{preview.extra_confirmation_reasons?.join(" and ")}</span>
                </div>
              )}
            </div>
            <button onClick={onConfirm} disabled={busy} className="tw-btn" style={{ width:"100%", padding:"12px 0" }}>
              {preview.asked ? "Confirm Large Order" : `Place Order · ₹${preview.total}`}
            </button>
          </div>
        ) : itemCount > 0 && (
          <button onClick={onPreview} className="tw-btn" style={{ width:"100%", padding:"12px 0" }}>
            Review Order →
          </button>
        )}
      </div>

      {order && <OrderTracker order={order} onCancel={onCancel} busy={busy} />}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   ORDER TRACKER
══════════════════════════════════════════════════════ */
function OrderTracker({ order, onCancel, busy }) {
  const idx = ORDER_STEPS.findIndex((s) => s.key === order.status);
  const cancelled = order.status === "CANCELLED";
  const pct = idx < 0 ? 0 : Math.round((idx / (ORDER_STEPS.length - 1)) * 100);

  return (
    <div className="tw-card fade-in" style={{ padding:16 }}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:14 }}>
        <div>
          <p style={{ fontWeight:700, fontSize:14 }}>Order #{order.order_id}</p>
          <p style={{ fontSize:12, color:"#777", marginTop:2 }}>₹{order.total}</p>
        </div>
        {cancelled ? <span className="tw-badge tw-badge-red">Cancelled</span>
          : order.status === "DELIVERED" ? <span className="tw-badge tw-badge-green">Delivered</span>
          : <span className="tw-badge tw-badge-orange">Live</span>}
      </div>

      {!cancelled && (
        <div style={{ position:"relative", paddingTop:4, paddingBottom:4 }}>
          <div style={{ position:"absolute", left:11, right:11, top:13, height:2, background:"#ECEAE6", borderRadius:9 }}>
            <div style={{ height:"100%", width:`${pct}%`, background:"#FF6B35", borderRadius:9, transition:"width .7s" }} />
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", position:"relative" }}>
            {ORDER_STEPS.map((step, i) => (
              <div key={step.key} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:5, width:"20%" }}>
                <div style={{ width:22, height:22, borderRadius:"50%", border:"2px solid",
                  display:"flex", alignItems:"center", justifyContent:"center", background:"#fff",
                  borderColor: i < idx ? "#239B70" : i === idx ? "#FF6B35" : "#ECEAE6",
                  fontSize:10, color: i < idx ? "#239B70" : "#fff" }}>
                  {i < idx && <I.Check />}
                  {i === idx && <span style={{ width:7, height:7, borderRadius:"50%", background:"#FF6B35", display:"block" }} />}
                </div>
                <span style={{ fontSize:9, fontWeight:600, textAlign:"center", lineHeight:1.25,
                  color: i === idx ? "#FF6B35" : i < idx ? "#239B70" : "#C9C7C3" }}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {["PLACED","ACCEPTED"].includes(order.status) && (
        <button onClick={onCancel} disabled={busy} className="tw-btn-danger" style={{ width:"100%", marginTop:12 }}>
          Cancel Order
        </button>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   DESKTOP SIDEBAR (inside shell-sidebar)
══════════════════════════════════════════════════════ */
function DesktopSidebar({ editProfile, desktopTab, setDesktopTab, cartCount, onLogout, profiles, setProfiles, token }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

  return (
    <>
      {/* Logo */}
      <div style={{ marginBottom:22, flexShrink:0 }}>
        <TwiggyGenieLogo size={36} dark={false} />
      </div>

      {/* Active profile badge */}
      <ActiveProfileBadge profiles={profiles} onManage={() => setDesktopTab("profiles")} />

      {/* Nav */}
      <nav style={{ display:"flex", flexDirection:"column", gap:4, flexShrink:0 }}>
        {[
          { id:"browse",   label:"Discover",   icon:<I.Home />    },
          { id:"genie",    label:"Ask Genie",  icon:<I.Sparkle /> },
          { id:"cart",     label:"My Cart",    icon:<I.Cart />,   badge:cartCount },
          { id:"profiles", label:"Profiles",   icon:<I.User />    },
          { id:"profile",  label:"Settings",   icon:<I.Bell />    },
        ].map(({ id, label, icon, badge }) => (
          <button key={id} onClick={() => setDesktopTab(id)}
            style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 12px", borderRadius:9,
              border:"none", cursor:"pointer", textAlign:"left", width:"100%", transition:"all .15s",
              background: desktopTab === id ? "#FFF0EB" : "transparent",
              color: desktopTab === id ? "#FF6B35" : "#555",
              fontSize:13.5, fontWeight: desktopTab === id ? 700 : 500 }}
            onMouseEnter={(e) => { if (desktopTab !== id) e.currentTarget.style.background="#F5F4F1"; }}
            onMouseLeave={(e) => { if (desktopTab !== id) e.currentTarget.style.background="transparent"; }}
          >
            {icon} {label}
            {badge > 0 && (
              <span style={{ marginLeft:"auto", background:"#FF6B35", color:"#fff",
                borderRadius:99, fontSize:9.5, fontWeight:700, padding:"1px 7px" }}>{badge}</span>
            )}
          </button>
        ))}
      </nav>

      {/* Spacer — scrollable area */}
      <div className="shell-sidebar-scroll" style={{ flex:1, minHeight:0 }} />

      {/* User card */}
      <div style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 8px",
        borderTop:"1px solid #ECEAE6", flexShrink:0 }}>
        {(() => {
          const active = profiles?.find((p) => p.is_active);
          return (
            <ProfileAvatar
              name={active?.profile_name || editProfile.name || "?"}
              photoUrl={active?.photo_url || null}
              size={34}
              active
            />
          );
        })()}
        <div style={{ minWidth:0, flex:1 }}>
          <p style={{ fontSize:12.5, fontWeight:700, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
            {editProfile.name || "You"}
          </p>
          <p style={{ fontSize:10.5, color:"#777", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
            {editProfile.city}
          </p>
        </div>
        <button onClick={onLogout} aria-label="Sign out"
          style={{ border:"none", background:"none", color:"#777", padding:4, cursor:"pointer", flexShrink:0 }}>
          <I.LogOut />
        </button>
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════════
   MOBILE BOTTOM NAV — uses .mobile-nav CSS class
   (hidden on desktop via media query in globals.css)
══════════════════════════════════════════════════════ */
function MobileNav({ activePanel, setActivePanel, cartCount }) {
  const tabs = [
    { id:"genie",    label:"Genie",    icon:<span aria-hidden="true" style={{ fontSize:16, lineHeight:1, height:17, display:"inline-flex", alignItems:"center", opacity: activePanel === "genie" ? 1 : 0.6 }}>♨️</span> },
    { id:"browse",   label:"Browse",   icon:<I.Home />    },
    { id:"cart",     label:"Cart",     icon:<I.Cart />,   badge:cartCount },
    { id:"profiles", label:"Profiles", icon:<I.User />    },
  ];
  return (
    <nav className="mobile-nav">
      {tabs.map(({ id, label, icon, badge }) => (
        <button key={id} onClick={() => setActivePanel(id)}
          style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3,
            padding:"10px 0 11px", border:"none", background:"none", cursor:"pointer",
            fontSize:10, fontWeight:600, position:"relative",
            color: activePanel === id ? "#FF6B35" : "#AAAAAA" }}>
          {icon}{label}
          {badge > 0 && (
            <span style={{ position:"absolute", top:6, right:"18%", width:16, height:16,
              background:"#FF6B35", color:"#fff", borderRadius:"50%",
              display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:700 }}>
              {badge}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}

/* ══════════════════════════════════════════════════════
   PROFILE PAGE CONTENT
══════════════════════════════════════════════════════ */
function ProfilePage({
  editProfile, setEditProfile, saveProfile, profileNotice, profile, onLogout, mobile,
  token, activeProfile, onProfileUpdated, onOpenProfiles,
}) {
  return (
    <div style={{ maxWidth: mobile ? "none" : 520 }}>
      <div className="tw-card" style={{ padding:24 }}>
        <h3 style={{ fontWeight:700, fontSize:16, marginBottom:16 }}>Profile & Preferences</h3>
        {activeProfile ? (
          <div style={{ background:"#FAF9F6", border:"1px solid #ECEAE6", borderRadius:12, padding:14, marginBottom:16 }}>
            <p style={{ fontSize:11, fontWeight:600, color:"#777", marginBottom:8, textTransform:"uppercase", letterSpacing:".06em" }}>
              Active Profile Photo · {activeProfile.profile_name}
            </p>
            <ProfilePhotoControl
              token={token}
              profile={activeProfile}
              onUpdated={onProfileUpdated}
              size={60}
            />
          </div>
        ) : (
          <div style={{ display:"flex", alignItems:"center", gap:12, background:"#FAF9F6", border:"1px solid #ECEAE6", borderRadius:12, padding:12, marginBottom:16 }}>
            <ProfileAvatar name={editProfile.name || "?"} size={44} active />
            <div style={{ flex:1, minWidth:0 }}>
              <p style={{ fontSize:12.5, fontWeight:600, color:"#202124" }}>Add a profile photo</p>
              <p style={{ fontSize:11, color:"#777" }}>Create a named profile to upload and switch photos.</p>
            </div>
            {onOpenProfiles && (
              <button type="button" onClick={onOpenProfiles} className="tw-btn-outline" style={{ fontSize:11.5, padding:"6px 10px" }}>
                Profiles
              </button>
            )}
          </div>
        )}
        <ProfileFields value={editProfile} onChange={setEditProfile} />
        <button onClick={saveProfile} className="tw-btn" style={{ width:"100%", marginTop:16, padding:"11px 0" }}>
          Save Profile
        </button>
        {profileNotice && (
          <p style={{ fontSize:12, color:"#239B70", textAlign:"center", marginTop:10, display:"flex", gap:6, justifyContent:"center" }}>
            <I.Check /> {profileNotice}
          </p>
        )}
        <p style={{ fontSize:11.5, color:"#AAAAAA", marginTop:14 }}>
          Signed in as {profile?.email}
        </p>
        {mobile && (
          <button onClick={onLogout} className="tw-btn-danger" style={{ width:"100%", marginTop:12 }}>
            <I.LogOut /> Sign out
          </button>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   ROOT PAGE
══════════════════════════════════════════════════════ */
export default function Home() {
  const [token,         setToken]        = useState(null);
  const [profile,       setProfile]      = useState(EMPTY);
  const [editProfile,   setEditProfile]  = useState(EMPTY);
  const [profiles,      setProfiles]     = useState([]);
  const [creds,         setCreds]        = useState({ email:"", password:"" });
  const [mode,          setMode]         = useState("login");
  const [mobileTab,     setMobileTab]    = useState("browse");
  const [desktopTab,    setDesktopTab]   = useState("browse");
  const [messages,      setMessages]     = useState([]);
  const [trace,         setTrace]        = useState([]);
  const [cart,          setCart]         = useState(null);
  const [preview,       setPreview]      = useState(null);
  const [order,         setOrder]        = useState(null);
  const [text,          setText]         = useState("");
  const [busy,          setBusy]         = useState(false);
  const [notice,        setNotice]       = useState("");
  const [profileNotice, setProfileNotice]= useState("");
  const session = useRef(null);
  const authInFlight = useRef(false);

  /* Poll order status */
  useEffect(() => {
    if (!token || !order || ["DELIVERED","CANCELLED"].includes(order.status)) return;
    const id = setInterval(async () => {
      try { setOrder(await callTool("track_order", { order_id:order.order_id })); } catch {}
    }, 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, order]);

  const guard = (fn) => async (...args) => {
    setNotice("");
    try { return await fn(...args); } catch (e) { setNotice(e.message); }
  };

  const callTool = async (name, args = {}, auth = token) => {
    try { return await api(`/api/tools/${name}`, { token:auth, body:args }); }
    catch (e) { setNotice(e.message); throw e; }
  };

  const signIn = async (event) => {
    event.preventDefault();
    if (authInFlight.current || busy) return;  // synchronous guard prevents duplicate submits
    authInFlight.current = true;
    setBusy(true);
    setNotice("");
    // Show warming-up status after 4 s if still waiting
    const coldTimer = setTimeout(
      () => setNotice("Connecting securely — the server may be warming up. Please wait…"),
      4000
    );
    try {
      const body = mode === "register" ? { ...creds, profile } : creds;
      const { access_token } = await api(`/api/auth/${mode}`, { body });
      clearTimeout(coldTimer);
      setNotice("");

      // Fetch profile, cart, and sub-profiles in parallel
      const [p, cartData, profilesData] = await Promise.all([
        api("/api/profile", { token: access_token }),
        api("/api/tools/view_cart", { token: access_token, body: {} }),
        api("/api/profiles", { token: access_token }),
      ]);
      setProfile(p);
      setEditProfile(p);
      setCart(cartData);
      setProfiles(profilesData || []);
      setToken(access_token);
    } catch (e) {
      clearTimeout(coldTimer);
      setNotice(e.message || "Sign-in failed. Please try again.");
    } finally {
      clearTimeout(coldTimer);
      authInFlight.current = false;
      setBusy(false);
    }
  };

  const add = guard(async (dish_id, quantity) => {
    setCart(await callTool("add_to_cart", { dish_id, quantity }));
    setPreview(null);
  });

  const saveProfile = guard(async () => {
    const saved = await api("/api/profile", { token, body:editProfile, method:"PUT" });
    setProfile(saved); setEditProfile(saved);
    setCart(await callTool("view_cart"));
    setPreview(null);
    setProfileNotice("Profile saved ✓");
    setTimeout(() => setProfileNotice(""), 3000);
  });

  async function send(message) {
    if (!message.trim() || busy) return;
    setBusy(true); setNotice(""); setText(""); setMobileTab("genie");
    setMessages((m) => [...m, { role:"you", text:message }, { role:"genie", text:"" }]);
    const append = (chunk) =>
      setMessages((m) => [...m.slice(0,-1), { role:"genie", text:m.at(-1).text + chunk }]);
    try {
      await streamChat(token, { message, session_id:session.current }, (e) => {
        if (e.type === "session")     session.current = e.session_id;
        if (e.type === "token")       append(e.text);
        if (e.type === "tool_call")   setTrace((t) => [...t, { name:e.name, args:e.args }]);
        if (e.type === "tool_result") {
          setTrace((t) => {
            const i = t.findIndex((x) => x.name === e.name && !x.result);
            return t.map((x, j) => (j === i ? { ...x, result:e.result } : x));
          });
          if (e.name === "place_order"  && e.result.order_id) { setOrder(e.result); setPreview(null); }
          if (e.name === "cancel_order" && e.result.order_id) setOrder(e.result);
          if (e.name === "add_to_cart") setPreview(null);
        }
        if (e.type === "preview") setPreview({ ...e.preview, viaChat:true });
        if (e.type === "cart")    setCart(e.cart);
        if (e.type === "error")   append(e.message);
      });
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  const confirm = guard(async () => {
    if (preview.viaChat) {
      const large = preview.asked;
      if (preview.needs_extra_confirmation) setPreview({ ...preview, asked:true });
      return send(large ? "confirm large order" : "yes");
    }
    if (preview.needs_extra_confirmation && !preview.asked)
      return setPreview({ ...preview, asked:true });
    setOrder(await callTool("place_order", {
      confirmation_id:preview.confirmation_id,
      confirm_over_limit:!!preview.asked,
    }));
    setPreview(null);
    setCart(await callTool("view_cart"));
  });

  const cancelOrder = guard(async () =>
    setOrder(await callTool("cancel_order", { order_id:order.order_id }))
  );

  const newChat = () => { session.current = null; setMessages([]); setTrace([]); setPreview(null); };
  const cartCount = cart?.items?.length || 0;
  const onLogout = () => location.reload();

  /* ── Auth ── */
  if (!token) {
    return (
      <AuthScreen mode={mode} setMode={setMode} creds={creds} setCreds={setCreds}
        profile={profile} setProfile={setProfile} onSubmit={signIn} notice={notice} busy={busy} />
    );
  }

  /* ── Shared panel instances ── */
  const cartPanel = (
    <CartPanel cart={cart} preview={preview} order={order} busy={busy} notice={notice}
      onAdd={add}
      onPreview={guard(async () => setPreview(await callTool("preview_order")))}
      onConfirm={confirm} onCancel={cancelOrder} />
  );

  const activeProfile = profiles?.find((p) => p.is_active) || null;
  const applyUpdatedProfile = (updated) => {
    if (!updated) return;
    setProfiles((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleProfileSwitched = async () => {
    // Immediately reset Genie context and re-validate cart under the new profile.
    session.current = null;
    setMessages([]);
    setTrace([]);
    setPreview(null);
    setNotice("");
    try {
      setCart(await api("/api/tools/view_cart", { token, body: {} }));
    } catch {}
  };

  const geniePanel = (
    <GeniePanel messages={messages} busy={busy} text={text} setText={setText}
      onSend={send} onNewChat={newChat} trace={trace} activeProfile={activeProfile} />
  );

  const browsePanel = <Browse tool={callTool} add={add} />;

  /* ═══ DESKTOP LAYOUT (≥1024px) — via CSS .app-shell ═══ */
  return (
    <>
      {/* ── Desktop 3-column grid shell ── */}
      <div className="app-shell">

        {/* Column 1: Sidebar */}
        <div className="shell-sidebar">
          <DesktopSidebar
            editProfile={editProfile}
            desktopTab={desktopTab}
            setDesktopTab={setDesktopTab}
            cartCount={cartCount}
            onLogout={onLogout}
            profiles={profiles}
            setProfiles={setProfiles}
            token={token}
          />
        </div>

        {/* Column 2: Main content */}
        <div className="shell-main">

          {/* Fixed header — greeting + hero (shown on browse) */}
          {desktopTab !== "genie" && (
            <div className="shell-main-header">
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", paddingTop:4, marginBottom:12 }}>
                <div>
                  <p style={{ fontSize:11, fontWeight:700, color:"#FF6B35", textTransform:"uppercase", letterSpacing:".08em" }}>
                    Delivery to · {editProfile.city}
                  </p>
                  <h2 style={{ fontSize:20, fontWeight:800, marginTop:1 }}>
                    {(() => { const h = new Date().getHours();
                      return `Good ${h<12?"morning":h<17?"afternoon":"evening"}, ${editProfile.name?.split(" ")[0]||"there"}`; })()}
                  </h2>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <button aria-label="Notifications" className="tw-btn-ghost" style={{ border:"1px solid #ECEAE6" }}>
                    <I.Bell />
                  </button>
                  <button aria-label="Profile" onClick={() => setDesktopTab("profile")} className="tw-btn-ghost" style={{ border:"1px solid #ECEAE6" }}>
                    <I.User />
                  </button>
                </div>
              </div>

              {/* Hero banner — only on browse */}
              {desktopTab === "browse" && (
                <div style={{ position:"relative", borderRadius:16, overflow:"hidden", height:160, marginBottom:16 }}>
                  <img src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1400&q=80"
                    alt="" style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} />
                  <div style={{ position:"absolute", inset:0,
                    background:"linear-gradient(to right, rgba(20,8,0,.75) 0%, rgba(20,8,0,.35) 55%, transparent 100%)" }} />
                  <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column",
                    justifyContent:"center", padding:"0 32px", maxWidth:500 }}>
                    <p style={{ color:"#fff", fontSize:22, fontWeight:800, lineHeight:1.2, marginBottom:5 }}>
                      Good food. Great mood.
                    </p>
                    <p style={{ color:"rgba(255,255,255,.85)", fontSize:13, marginBottom:12 }}>
                      Discover something delicious today — or just ask Genie.
                    </p>
                    <div style={{ display:"flex", gap:8 }}>
                      <button onClick={() => setDesktopTab("browse")} className="tw-btn" style={{ padding:"8px 16px", fontSize:12 }}>
                        Explore Restaurants
                      </button>
                      <button onClick={() => setDesktopTab("genie")}
                        style={{ background:"#fff", border:"none", color:"#202124", borderRadius:8,
                          padding:"8px 16px", fontSize:12, fontWeight:600, cursor:"pointer" }}>
                        Ask Genie
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Genie tab fills the whole column height */}
          {desktopTab === "genie" && (
            <div className="shell-main-genie">
              {/* Genie header area */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 0 12px", flexShrink:0 }}>
                <div>
                  <p style={{ fontSize:11, fontWeight:700, color:"#FF6B35", textTransform:"uppercase", letterSpacing:".08em" }}>
                    AI Food Assistant
                  </p>
                  <h2 style={{ fontSize:20, fontWeight:800, marginTop:1 }}>Genie</h2>
                </div>
              </div>
              {/* Genie panel fills remaining space */}
              <div style={{ flex:1, minHeight:0 }}>
                {geniePanel}
              </div>
            </div>
          )}

          {/* Browse, Cart, Profile scroll independently */}
          {desktopTab !== "genie" && (
            <div className="shell-main-content">
              {desktopTab === "browse"  && browsePanel}
              {desktopTab === "cart"    && cartPanel}
              {desktopTab === "profiles" && (
                <div style={{ maxWidth: 560 }}>
                  <ProfilesPanel
                    token={token}
                    profiles={profiles}
                    setProfiles={setProfiles}
                    onActivated={handleProfileSwitched}
                  />
                </div>
              )}
              {desktopTab === "profile" && (
                <ProfilePage editProfile={editProfile} setEditProfile={setEditProfile}
                  saveProfile={saveProfile} profileNotice={profileNotice}
                  profile={profile} onLogout={onLogout} mobile={false}
                  token={token} activeProfile={activeProfile}
                  onProfileUpdated={applyUpdatedProfile}
                  onOpenProfiles={() => setDesktopTab("profiles")} />
              )}
            </div>
          )}
        </div>

        {/* Column 3: Cart rail */}
        <div className="shell-cart">
          {cartPanel}
        </div>
      </div>

      {/* ═══ MOBILE LAYOUT (<1024px) — via CSS .app-shell-mobile ═══ */}
      <div className="app-shell-mobile">

        {/* Mobile sticky header */}
        <div style={{ padding:"12px 16px", background:"#fff", borderBottom:"1px solid #ECEAE6",
          display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
          <TwiggyGenieLogo size={30} dark={false} />
          <span style={{ fontSize:11, color:"#777", display:"flex", alignItems:"center", gap:3 }}>
            <I.MapPin /> {editProfile.city}
          </span>
        </div>

        {/* Scrollable content — hidden on Genie tab so no empty gap pushes Genie down */}
        {mobileTab !== "genie" && (
          <div className="mobile-content">
            {mobileTab === "browse"   && browsePanel}
            {mobileTab === "cart"     && cartPanel}
            {mobileTab === "profiles" && (
              <ProfilesPanel
                token={token}
                profiles={profiles}
                setProfiles={setProfiles}
                onActivated={handleProfileSwitched}
              />
            )}
            {mobileTab === "profile"  && (
              <ProfilePage editProfile={editProfile} setEditProfile={setEditProfile}
                saveProfile={saveProfile} profileNotice={profileNotice}
                profile={profile} onLogout={onLogout} mobile
                token={token} activeProfile={activeProfile}
                onProfileUpdated={applyUpdatedProfile}
                onOpenProfiles={() => setMobileTab("profiles")} />
            )}
          </div>
        )}

        {/* Mobile Genie — sits directly below header and above fixed bottom nav */}
        {mobileTab === "genie" && (
          <div className="mobile-genie-wrap">
            {geniePanel}
          </div>
        )}
      </div>

      {/* Mobile bottom nav — hidden on desktop via CSS media query */}
      <MobileNav activePanel={mobileTab} setActivePanel={setMobileTab} cartCount={cartCount} />
    </>
  );
}
