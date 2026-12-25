"use client";
import { useEffect, useRef, useState } from "react";
import { api, streamChat } from "../lib/api";
import Browse from "./browse";
import ProfileFields, { EMPTY } from "./profile-fields";
import { getDishImage } from "../lib/images";

/* ═══ ICONS (inline SVG — Lucide style, zero deps) ═══ */
const I = {
  Send: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  Sparkle: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
    </svg>
  ),
  SparkleWhite: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
      <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
    </svg>
  ),
  Cart: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
    </svg>
  ),
  MapPin: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  Clock: () => (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  Plus: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  Minus: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  Trash: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
      <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
    </svg>
  ),
  User: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  Compass: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
    </svg>
  ),
  LogOut: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
      <polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
  Refresh: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-5.1L1 10"/>
    </svg>
  ),
  Check: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Warning: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  Bike: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/>
      <path d="M15 6a1 1 0 0 0-1-1h-1"/><path d="M15 6l-3 7-4.5-2.5-1.5-6.5"/><path d="M15 6h3l-1.5 5H12l-.5-3H9"/>
    </svg>
  ),
  Bell: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  Search: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  Home: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  Spin: () => (
    <svg className="tw-spin" style={{ display:"inline-block" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="10" strokeOpacity=".25"/><path d="M12 2a10 10 0 0 1 10 10"/>
    </svg>
  ),
};

/* ═══ Shared constants ═══ */
const SUGGESTED = [
  { icon: "🌶️", text: "Spicy vegetarian food under ₹300" },
  { icon: "🍛", text: "Chicken biryani for two" },
  { icon: "🫧", text: "Jain-friendly meals nearby" },
  { icon: "🥗", text: "Something healthy under ₹250" },
];

const ORDER_STEPS = [
  { key: "PLACED",           label: "Placed"    },
  { key: "ACCEPTED",         label: "Accepted"  },
  { key: "PREPARING",        label: "Cooking"   },
  { key: "OUT_FOR_DELIVERY", label: "On way"    },
  { key: "DELIVERED",        label: "Delivered" },
];

/* ═══════════════════════════════════════════════════════
   AUTH SCREEN — 45:55 split, fits 100vh
═══════════════════════════════════════════════════════ */
function AuthScreen({ mode, setMode, creds, setCreds, profile, setProfile, onSubmit, notice }) {
  return (
    <div style={{ display:"flex", minHeight:"100vh" }}>

      {/* ── LEFT (45%): food visual ── */}
      <div style={{
        width:"45%", position:"relative", overflow:"hidden",
        display:"flex", flexDirection:"column", justifyContent:"space-between",
        padding:"48px", color:"#fff",
      }}>
        {/* Background food photo */}
        <img
          src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80"
          alt=""
          className="food-img"
          style={{ position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"cover" }}
        />
        {/* Dark warm overlay */}
        <div style={{
          position:"absolute", inset:0,
          background:"linear-gradient(160deg, rgba(20,8,0,.55) 0%, rgba(61,21,0,.35) 45%, rgba(255,107,53,.25) 100%)",
        }} />

        {/* Logo */}
        <div style={{ position:"relative", display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:42, height:42, borderRadius:12, background:"#FF6B35", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <I.SparkleWhite />
          </div>
          <div>
            <p style={{ fontWeight:800, fontSize:19, lineHeight:1.1 }}>Twiggy + Genie</p>
            <p style={{ fontSize:11, opacity:.75 }}>AI-powered food delivery</p>
          </div>
        </div>

        {/* Tagline */}
        <div style={{ position:"relative" }}>
          <h1 style={{ fontSize:40, fontWeight:800, lineHeight:1.15, letterSpacing:"-0.02em", marginBottom:14 }}>
            Good food.<br/>Great mood.
          </h1>
          <p style={{ fontSize:15, lineHeight:1.6, opacity:.85, maxWidth:380 }}>
            Tell Genie what you feel like eating. It finds dishes that respect your diet and budget, then places your order — all through natural conversation.
          </p>
          {/* Example prompts */}
          <div style={{ marginTop:20, display:"flex", flexDirection:"column", gap:8 }}>
            {SUGGESTED.slice(0,3).map((s) => (
              <div key={s.text} style={{
                display:"flex", alignItems:"center", gap:10,
                background:"rgba(255,255,255,.12)", backdropFilter:"blur(6px)",
                borderRadius:10, padding:"8px 14px", fontSize:13, width:"fit-content",
              }}>
                <span style={{ fontSize:15 }}>{s.icon}</span>
                <span style={{ opacity:.92 }}>"{s.text}"</span>
              </div>
            ))}
          </div>
        </div>

        <p style={{ position:"relative", fontSize:11, opacity:.5 }}>
          Nothing is ordered until you confirm.
        </p>
      </div>

      {/* ── RIGHT (55%): form ── */}
      <div style={{
        width:"55%", display:"flex", alignItems:"center", justifyContent:"center",
        background:"#FAF9F6", padding:"24px", overflowY:"auto", maxHeight:"100vh",
      }}>
        <div style={{ width:"100%", maxWidth:440 }}>

          {/* Mobile logo (visible < lg) */}
          <div className="lg:hidden" style={{ display:"flex", alignItems:"center", gap:8, marginBottom:24 }}>
            <div style={{ width:36, height:36, borderRadius:10, background:"#FF6B35", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <I.SparkleWhite />
            </div>
            <span style={{ fontWeight:800, fontSize:18 }}>Twiggy + Genie</span>
          </div>

          <div className="tw-card" style={{ padding:32 }}>
            <div style={{ marginBottom:20 }}>
              <h2 style={{ fontSize:22, fontWeight:800 }}>
                {mode === "register" ? "Create your account" : "Welcome back"}
              </h2>
              <p style={{ fontSize:13, color:"#777", marginTop:4 }}>
                {mode === "register" ? "Set your food preferences to personalise Genie" : "Sign in to continue ordering"}
              </p>
            </div>

            <form onSubmit={onSubmit} style={{ display:"flex", flexDirection:"column", gap:14 }}>

              {/* Email + password side by side? no — stacked but compact */}
              <div>
                <label className="block text-[11px] font-semibold text-[#777] mb-1 uppercase tracking-wide">Email</label>
                <input type="email" required placeholder="you@example.com"
                  value={creds.email}
                  onChange={(e) => setCreds({ ...creds, email: e.target.value })}
                  aria-label="Email" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#777] mb-1 uppercase tracking-wide">Password</label>
                <input type="password" required minLength={8}
                  placeholder={mode === "register" ? "Min. 8 characters" : "Your password"}
                  value={creds.password}
                  onChange={(e) => setCreds({ ...creds, password: e.target.value })}
                  aria-label="Password" />
              </div>

              {/* Registration preferences — compact grid */}
              {mode === "register" && (
                <div style={{ borderTop:"1px solid #ECEAE6", paddingTop:14, marginTop:2 }}>
                  <p style={{ fontSize:11, fontWeight:700, color:"#777", textTransform:"uppercase", letterSpacing:".06em", marginBottom:10 }}>
                    Your Food Preferences
                  </p>
                  <ProfileFields value={profile} onChange={setProfile} compact />
                </div>
              )}

              {notice && (
                <div style={{ display:"flex", gap:8, alignItems:"flex-start",
                  background:"#FDECEA", border:"1px solid rgba(217,48,37,.2)", borderRadius:10,
                  padding:"10px 12px", fontSize:12, color:"#D93025" }}>
                  <I.Warning /><span>{notice}</span>
                </div>
              )}

              <button type="submit" className="tw-btn" style={{ width:"100%", padding:"12px 0", fontSize:14 }}>
                {mode === "register" ? "Create Account →" : "Sign In →"}
              </button>
            </form>

            <div style={{ textAlign:"center", marginTop:14 }}>
              <button type="button"
                onClick={() => setMode(mode === "register" ? "login" : "register")}
                style={{ background:"none", border:"none", fontSize:13, color:"#777", fontWeight:500 }}>
                {mode === "register"
                  ? "Already have an account? Sign in"
                  : "New here? Create an account"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   GENIE CHAT PANEL
═══════════════════════════════════════════════════════ */
function GeniePanel({ messages, busy, text, setText, onSend, onNewChat, trace }) {
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block:"nearest" }); }, [messages]);
  const empty = messages.length === 0;

  return (
    <section className="tw-card" style={{
      display:"flex", flexDirection:"column", height:"100%",
      overflow:"hidden", borderRadius:20,
    }}>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
        padding:"14px 20px", borderBottom:"1px solid #ECEAE6", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ position:"relative" }}>
            <div style={{ width:38, height:38, borderRadius:12,
              background:"linear-gradient(135deg,#FF6B35,#F4511E)",
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <I.SparkleWhite />
            </div>
            <span style={{ position:"absolute", bottom:-1, right:-1, width:10, height:10,
              background:"#239B70", border:"2px solid #fff", borderRadius:"50%" }} />
          </div>
          <div>
            <p style={{ fontWeight:700, fontSize:14, lineHeight:1.2 }}>Genie</p>
            <p style={{ fontSize:10, color:"#239B70", fontWeight:600 }}>Online · your AI food assistant</p>
          </div>
        </div>
        <button onClick={onNewChat} disabled={busy} className="tw-btn-ghost" style={{ fontSize:12 }}>
          <I.Refresh /> New chat
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex:1, overflowY:"auto", padding:"20px", display:"flex", flexDirection:"column", gap:12 }}>
        {empty ? (
          <div className="fade-in" style={{ flex:1, display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center", textAlign:"center", gap:16, padding:12 }}>
            <div style={{ width:56, height:56, borderRadius:16,
              background:"linear-gradient(135deg,#FF6B35,#F4511E)",
              display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 8px 24px rgba(255,107,53,.3)" }}>
              <I.SparkleWhite />
            </div>
            <div>
              <p style={{ fontWeight:700, fontSize:16 }}>Hi, I'm Genie</p>
              <p style={{ fontSize:13, color:"#777", marginTop:4 }}>
                Tell me what you feel like eating — I'll handle the rest.
              </p>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8, width:"100%", maxWidth:340 }}>
              {SUGGESTED.map((s) => (
                <button key={s.text} onClick={() => onSend(s.text)}
                  style={{
                    display:"flex", alignItems:"center", gap:12, textAlign:"left",
                    background:"#FAF9F6", border:"1px solid #ECEAE6", borderRadius:12,
                    padding:"10px 14px", fontSize:13, color:"#555", cursor:"pointer", width:"100%",
                    transition:"all .15s",
                  }}
                  onMouseEnter={(e)=>{e.currentTarget.style.borderColor="rgba(255,107,53,.5)";e.currentTarget.style.background="#FFF0EB";}}
                  onMouseLeave={(e)=>{e.currentTarget.style.borderColor="#ECEAE6";e.currentTarget.style.background="#FAF9F6";}}
                >
                  <span style={{ fontSize:16 }}>{s.icon}</span>
                  <span>{s.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className="fade-in" style={{
              display:"flex",
              justifyContent: m.role === "you" ? "flex-end" : "flex-start",
              alignItems:"flex-end", gap:8,
            }}>
              {m.role === "genie" && (
                <div style={{ width:26, height:26, borderRadius:8, flexShrink:0,
                  background:"linear-gradient(135deg,#FF6B35,#F4511E)",
                  display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <I.SparkleWhite />
                </div>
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

      {/* Tool trace */}
      {trace.length > 0 && (
        <details style={{ borderTop:"1px solid #ECEAE6", flexShrink:0 }}>
          <summary style={{ padding:"8px 20px", fontSize:11, color:"#AAAAAA", cursor:"pointer", userSelect:"none" }}>
            ⚙ {trace.length} tool call{trace.length !== 1 ? "s" : ""} · click to inspect
          </summary>
          <div style={{ padding:"0 20px 12px", display:"flex", flexDirection:"column", gap:6, maxHeight:160, overflowY:"auto" }}>
            {trace.map((t, i) => <ToolCall key={i} t={t} />)}
          </div>
        </details>
      )}

      {/* Input bar */}
      <form onSubmit={(e) => { e.preventDefault(); onSend(text); }}
        style={{ display:"flex", gap:8, padding:"14px 20px", borderTop:"1px solid #ECEAE6", flexShrink:0 }}>
        <input
          aria-label="Message Genie" placeholder="What would you like to eat?"
          value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key==="Enter" && !e.shiftKey) { e.preventDefault(); onSend(text); } }}
          style={{ flex:1, borderRadius:12 }}
        />
        <button type="submit" disabled={busy || !text.trim()}
          style={{
            width:44, height:44, borderRadius:12, border:"none", flexShrink:0,
            display:"flex", alignItems:"center", justifyContent:"center",
            background: busy || !text.trim() ? "#DDDDDD" : "#FF6B35",
            color:"#fff", cursor: busy || !text.trim() ? "not-allowed" : "pointer",
            boxShadow: busy || !text.trim() ? "none" : "0 2px 8px rgba(255,107,53,.4)",
            transition:"all .15s",
          }}>
          {busy ? <I.Spin /> : <I.Send />}
        </button>
      </form>
    </section>
  );
}

/* ═══ Tool call row ═══ */
function ToolCall({ t }) {
  const [open, setOpen] = useState(false);
  const done = !!t.result;
  const blocked = done && t.result?.error;
  return (
    <div style={{
      borderRadius:8, border:"1px solid", fontSize:11, overflow:"hidden",
      borderColor: blocked ? "rgba(217,48,37,.3)" : done ? "rgba(35,155,112,.3)" : "#ECEAE6",
      background:   blocked ? "#FDECEA"       : done ? "#E6F4EF"     : "#FAF9F6",
    }}>
      <button onClick={() => setOpen(!open)}
        style={{ width:"100%", display:"flex", alignItems:"center", gap:8,
          padding:"6px 10px", background:"none", border:"none",
          fontSize:11, fontWeight:600, textAlign:"left", cursor:"pointer" }}>
        {!done ? <I.Spin /> : blocked ? <span style={{ color:"#D93025" }}>✗</span> : <span style={{ color:"#239B70" }}>✓</span>}
        <span style={{ flex:1, color:"#555", fontFamily:"monospace" }}>
          {t.name.replace(/_/g," ")}
        </span>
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

/* ═══════════════════════════════════════════════════════
   CART PANEL — with food thumbnails
═══════════════════════════════════════════════════════ */
function CartThumb({ name, cuisine }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const src = getDishImage(name, cuisine || "");
  return (
    <div style={{ width:44, height:44, borderRadius:9, overflow:"hidden", flexShrink:0, position:"relative" }}>
      {!loaded && <div className="img-placeholder" style={{ position:"absolute", inset:0 }} />}
      <img src={error ? "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=200&q=80" : src}
        alt={name} className="food-img"
        style={{ opacity: loaded ? 1 : 0, transition:"opacity .3s" }}
        onLoad={() => setLoaded(true)}
        onError={() => { setError(true); setLoaded(true); }} />
    </div>
  );
}

function CartPanel({ cart, preview, order, busy, notice, onAdd, onPreview, onConfirm, onCancel }) {
  const items = cart?.items || [];
  const itemCount = items.length;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>

      {notice && (
        <div style={{ display:"flex", gap:8, alignItems:"flex-start",
          background:"#FDECEA", border:"1px solid rgba(217,48,37,.2)", borderRadius:12,
          padding:"10px 12px", fontSize:12, color:"#D93025" }} className="fade-in">
          <I.Warning /><span>{notice}</span>
        </div>
      )}

      {/* Cart card */}
      <div className="tw-card" style={{ padding:16, display:"flex", flexDirection:"column", gap:12 }}>

        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <h3 style={{ fontWeight:700, fontSize:15 }}>Your Cart</h3>
          {itemCount > 0 && (
            <span className="tw-badge tw-badge-orange">{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
          )}
        </div>

        {cart?.restaurant_name && (
          <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:"#777",
            background:"#FAF9F6", borderRadius:9, padding:"7px 10px" }}>
            <I.MapPin />
            <span style={{ fontWeight:600 }}>{cart.restaurant_name}</span>
            {cart.eta_minutes && (
              <span style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:4 }}>
                <I.Clock />~{cart.eta_minutes} min
              </span>
            )}
          </div>
        )}

        {itemCount === 0 ? (
          <div style={{ textAlign:"center", padding:"20px 0" }}>
            <p style={{ fontSize:26, marginBottom:6 }}>🛒</p>
            <p style={{ fontSize:13, color:"#777" }}>Your cart is empty</p>
            <p style={{ fontSize:11.5, color:"#AAAAAA", marginTop:3 }}>
              Ask Genie or browse restaurants to add dishes
            </p>
          </div>
        ) : (
          <div>
            {items.map((item) => (
              <div key={item.dish_id} style={{
                display:"flex", alignItems:"center", gap:10,
                padding:"9px 0", borderBottom:"1px solid #F5F4F1",
              }}>
                <CartThumb name={item.name} />
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:13, fontWeight:600,
                    whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                    {item.name}
                  </p>
                  <p style={{ fontSize:11, color:"#777" }}>₹{item.unit_price ?? Math.round(item.line_total / item.quantity)} each</p>
                  {item.blocked_because?.length > 0 && (
                    <p style={{ fontSize:10.5, color:"#D93025" }}>{item.blocked_because.join(", ")}</p>
                  )}
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
                  <button onClick={() => onAdd(item.dish_id, item.quantity - 1)}
                    aria-label={`Fewer ${item.name}`}
                    style={{ width:24, height:24, borderRadius:6, border:"1px solid #ECEAE6",
                      background:"#fff", display:"flex", alignItems:"center", justifyContent:"center",
                      color:"#555", padding:0 }}>
                    <I.Minus />
                  </button>
                  <span style={{ width:20, textAlign:"center", fontSize:13, fontWeight:700 }}>{item.quantity}</span>
                  <button onClick={() => onAdd(item.dish_id, item.quantity + 1)}
                    aria-label={`More ${item.name}`}
                    style={{ width:24, height:24, borderRadius:6, border:"1px solid #ECEAE6",
                      background:"#fff", display:"flex", alignItems:"center", justifyContent:"center",
                      color:"#555", padding:0 }}>
                    <I.Plus />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Warnings */}
        {cart?.warnings?.map((w) => (
          <div key={w} style={{ display:"flex", gap:6, fontSize:11.5, color:"#F4511E",
            background:"#FFF0EB", borderRadius:9, padding:"8px 10px" }}>
            <I.Warning /><span>{w}</span>
          </div>
        ))}

        {/* Totals */}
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

        {/* Preview / checkout */}
        {preview ? (
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ background:"#FAF9F6", border:"1px solid #ECEAE6", borderRadius:12, padding:12, fontSize:12 }}>
              <div style={{ display:"flex", gap:6, alignItems:"flex-start", color:"#777", marginBottom: preview.needs_extra_confirmation ? 8 : 0 }}>
                <I.MapPin /><span>{preview.address || "No address saved — add one in Profile"}</span>
              </div>
              {preview.needs_extra_confirmation && (
                <div style={{ display:"flex", gap:6, alignItems:"flex-start", color:"#F4511E",
                  background:"#FFF0EB", borderRadius:8, padding:"6px 8px" }}>
                  <I.Warning /><span>{preview.extra_confirmation_reasons?.join(" and ")}</span>
                </div>
              )}
            </div>
            <button onClick={onConfirm} disabled={busy} className="tw-btn"
              style={{ width:"100%", padding:"12px 0" }}>
              {preview.asked ? "Confirm Large Order" : `Place Order · ₹${preview.total}`}
            </button>
          </div>
        ) : itemCount > 0 && (
          <button onClick={onPreview} className="tw-btn" style={{ width:"100%", padding:"12px 0" }}>
            Review Order →
          </button>
        )}
      </div>

      {/* Order tracker */}
      {order && <OrderTracker order={order} onCancel={onCancel} busy={busy} />}
    </div>
  );
}

/* ═══ Order tracker ═══ */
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
        <div style={{ position:"relative", paddingTop:2, paddingBottom:2 }}>
          <div style={{ position:"absolute", left:6, right:6, top:9, height:2, background:"#ECEAE6", borderRadius:9 }}>
            <div style={{ height:"100%", width:`${pct}%`, background:"#FF6B35", borderRadius:9, transition:"width .7s" }} />
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", position:"relative" }}>
            {ORDER_STEPS.map((step, i) => (
              <div key={step.key} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6, width:"20%" }}>
                <div style={{
                  width:22, height:22, borderRadius:"50%", border:"2px solid",
                  display:"flex", alignItems:"center", justifyContent:"center", background:"#fff",
                  borderColor: i < idx ? "#239B70" : i === idx ? "#FF6B35" : "#ECEAE6",
                  color: i < idx ? "#239B70" : "#fff", fontSize:10,
                }}>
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
        <button onClick={onCancel} disabled={busy} className="tw-btn-danger"
          style={{ width:"100%", marginTop:12 }}>
          Cancel Order
        </button>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   MOBILE BOTTOM NAV
═══════════════════════════════════════════════════════ */
function MobileNav({ activePanel, setActivePanel, cartCount }) {
  const tabs = [
    { id:"genie",   label:"Genie",   icon:<I.Sparkle /> },
    { id:"browse",  label:"Browse",  icon:<I.Compass /> },
    { id:"cart",    label:"Cart",    icon:<I.Cart />, badge:cartCount },
    { id:"profile", label:"Profile", icon:<I.User />   },
  ];
  return (
    <nav style={{
      position:"fixed", bottom:0, left:0, right:0, zIndex:50,
      background:"#fff", borderTop:"1px solid #ECEAE6", boxShadow:"0 -1px 8px rgba(0,0,0,.05)",
    }}>
      <div style={{ display:"flex" }}>
        {tabs.map(({ id, label, icon, badge }) => (
          <button key={id} onClick={() => setActivePanel(id)}
            style={{
              flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3,
              padding:"9px 0 10px", border:"none", background:"none",
              fontSize:10, fontWeight:600, position:"relative",
              color: activePanel === id ? "#FF6B35" : "#AAAAAA",
            }}>
            {icon}{label}
            {badge > 0 && (
              <span style={{ position:"absolute", top:5, right:"22%", width:16, height:16,
                background:"#FF6B35", color:"#fff", borderRadius:"50%",
                display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:700 }}>
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}

/* ═══════════════════════════════════════════════════════
   ROOT PAGE
═══════════════════════════════════════════════════════ */
export default function Home() {
  const [token, setToken] = useState(null);
  const [profile, setProfile] = useState(EMPTY);
  const [editProfile, setEditProfile] = useState(EMPTY);
  const [creds, setCreds] = useState({ email:"", password:"" });
  const [mode, setMode] = useState("register");
  const [mobileTab, setMobileTab] = useState("browse");
  const [desktopTab, setDesktopTab] = useState("browse");
  const [messages, setMessages] = useState([]);
  const [trace, setTrace] = useState([]);
  const [cart, setCart] = useState(null);
  const [preview, setPreview] = useState(null);
  const [order, setOrder] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const session = useRef(null);

  /* Poll order status */
  useEffect(() => {
    if (!token || !order || ["DELIVERED","CANCELLED"].includes(order.status)) return;
    const id = setInterval(async () => {
      try { setOrder(await callTool("track_order", { order_id: order.order_id })); } catch {}
    }, 10000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, order]);

  const guard = (fn) => async (...args) => {
    setNotice("");
    try { return await fn(...args); } catch (e) { setNotice(e.message); }
  };

  const callTool = async (name, args = {}, auth = token) => {
    try {
      return await api(`/api/tools/${name}`, { token: auth, body: args });
    } catch (e) { setNotice(e.message); throw e; }
  };

  const signIn = guard(async (event) => {
    event.preventDefault();
    const body = mode === "register" ? { ...creds, profile } : creds;
    const { access_token } = await api(`/api/auth/${mode}`, { body });
    const p = await api("/api/profile", { token: access_token });
    setProfile(p); setEditProfile(p);
    setCart(await callTool("view_cart", {}, access_token));
    setToken(access_token);
    setDesktopTab("browse"); setMobileTab("browse");
  });

  const add = guard(async (dish_id, quantity) => {
    setCart(await callTool("add_to_cart", { dish_id, quantity }));
    setPreview(null);
  });

  const saveProfile = guard(async () => {
    const saved = await api("/api/profile", { token, body: editProfile, method:"PUT" });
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
      await streamChat(token, { message, session_id: session.current }, (e) => {
        if (e.type === "session")   session.current = e.session_id;
        if (e.type === "token")     append(e.text);
        if (e.type === "tool_call") setTrace((t) => [...t, { name:e.name, args:e.args }]);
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
      confirmation_id: preview.confirmation_id,
      confirm_over_limit: !!preview.asked,
    }));
    setPreview(null);
    setCart(await callTool("view_cart"));
  });

  const cancelOrder = guard(async () =>
    setOrder(await callTool("cancel_order", { order_id: order.order_id }))
  );

  const newChat = () => {
    session.current = null;
    setMessages([]); setTrace([]); setPreview(null);
  };

  const cartCount = cart?.items?.length || 0;

  /* ── AUTH ── */
  if (!token) {
    return (
      <AuthScreen
        mode={mode} setMode={setMode}
        creds={creds} setCreds={setCreds}
        profile={profile} setProfile={setProfile}
        onSubmit={signIn} notice={notice}
      />
    );
  }

  /* ── Shared panels ── */
  const cartPanel = (
    <CartPanel
      cart={cart} preview={preview} order={order} busy={busy} notice={notice}
      onAdd={add}
      onPreview={guard(async () => setPreview(await callTool("preview_order")))}
      onConfirm={confirm} onCancel={cancelOrder}
    />
  );
  const geniePanel = (
    <GeniePanel
      messages={messages} busy={busy} text={text} setText={setText}
      onSend={send} onNewChat={newChat} trace={trace}
    />
  );
  const browsePanel = (
    <Browse tool={callTool} add={add} profile={profile} />
  );

  /* ── DESKTOP GRID ── */
  return (
    <>
      <div className="hidden lg:block" style={{ height:"100vh", overflow:"hidden" }}>
        <div style={{
          display:"grid",
          gridTemplateColumns:"240px minmax(0,1fr) 340px",
          height:"100%",
          maxWidth:1800, margin:"0 auto",
        }}>

          {/* ── Sidebar nav ── */}
          <div style={{ background:"#fff", borderRight:"1px solid #ECEAE6", padding:"20px 16px",
            display:"flex", flexDirection:"column", minHeight:0 }}>
            {/* Logo */}
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:22 }}>
              <div style={{ width:38, height:38, borderRadius:11,
                background:"linear-gradient(135deg,#FF6B35,#F4511E)",
                display:"flex", alignItems:"center", justifyContent:"center" }}>
                <I.SparkleWhite />
              </div>
              <div>
                <p style={{ fontWeight:800, fontSize:14.5, lineHeight:1.15 }}>Twiggy + Genie</p>
                <p style={{ fontSize:9.5, color:"#777" }}>AI food delivery</p>
              </div>
            </div>

            {/* Nav items */}
            <nav style={{ display:"flex", flexDirection:"column", gap:4 }}>
              {[
                { id:"browse",  label:"Discover",   icon:<I.Home />    },
                { id:"genie",   label:"Ask Genie",  icon:<I.Sparkle /> },
                { id:"cart",    label:"My Cart",    icon:<I.Cart />, badge:cartCount },
                { id:"profile", label:"Profile",    icon:<I.User />   },
              ].map(({ id, label, icon, badge }) => (
                <button key={id} onClick={() => setDesktopTab(id)}
                  style={{
                    display:"flex", alignItems:"center", gap:10,
                    padding:"9px 12px", borderRadius:9, border:"none",
                    background: desktopTab === id ? "#FFF0EB" : "transparent",
                    color: desktopTab === id ? "#FF6B35" : "#555",
                    fontSize:13.5, fontWeight: desktopTab === id ? 700 : 500,
                    cursor:"pointer", textAlign:"left", position:"relative",
                    transition:"all .15s",
                  }}
                  onMouseEnter={(e)=>{ if(desktopTab!==id){ e.currentTarget.style.background="#F5F4F1"; } }}
                  onMouseLeave={(e)=>{ if(desktopTab!==id){ e.currentTarget.style.background="transparent"; } }}
                >
                  {icon} {label}
                  {badge > 0 && (
                    <span style={{ marginLeft:"auto", background:"#FF6B35", color:"#fff",
                      borderRadius:99, fontSize:9.5, fontWeight:700, padding:"1px 7px" }}>
                      {badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            {/* Spacer */}
            <div style={{ flex:1 }} />

            {/* User card */}
            <div style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 8px",
              borderTop:"1px solid #ECEAE6", marginTop:8 }}>
              <div style={{ width:32, height:32, borderRadius:9,
                background:"linear-gradient(135deg,#FF6B35,#F4511E)", color:"#fff",
                display:"flex", alignItems:"center", justifyContent:"center",
                fontWeight:800, fontSize:13 }}>
                {(editProfile.name?.[0] || "?").toUpperCase()}
              </div>
              <div style={{ minWidth:0, flex:1 }}>
                <p style={{ fontSize:12.5, fontWeight:700,
                  whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                  {editProfile.name || "You"}
                </p>
                <p style={{ fontSize:10.5, color:"#777",
                  whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                  {editProfile.city}
                </p>
              </div>
              <button onClick={() => location.reload()} aria-label="Sign out"
                style={{ border:"none", background:"none", color:"#777", padding:4, cursor:"pointer" }}>
                <I.LogOut />
              </button>
            </div>
          </div>

          {/* ── Main content ── */}
          <div style={{ minWidth:0, height:"100%", overflowY:"auto", padding:"20px 24px" }}>

            {/* Dashboard header */}
            <header style={{ marginBottom:20 }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
                {/* Greeting */}
                <div>
                  <p style={{ fontSize:11, fontWeight:700, color:"#FF6B35", textTransform:"uppercase", letterSpacing:".08em" }}>
                    Delivery to · {editProfile.city}
                  </p>
                  <h2 style={{ fontSize:22, fontWeight:800, marginTop:2 }}>
                    {(() => { const h = new Date().getHours();
                      return `Good ${h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"}, ${editProfile.name?.split(" ")[0] || "there"}`; })()}
                  </h2>
                </div>
                {/* Actions */}
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <button aria-label="Notifications" className="tw-btn-ghost" style={{ border:"1px solid #ECEAE6" }}>
                    <I.Bell />
                  </button>
                  <button aria-label="Profile" onClick={() => setDesktopTab("profile")} className="tw-btn-ghost" style={{ border:"1px solid #ECEAE6" }}>
                    <I.User />
                  </button>
                </div>
              </div>

              {/* Hero banner */}
              <div style={{
                position:"relative", borderRadius:16, overflow:"hidden", height:180,
                marginBottom:20,
              }}>
                <img src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1400&q=80"
                  alt="Delicious food" className="food-img"
                  style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                <div style={{ position:"absolute", inset:0,
                  background:"linear-gradient(to right, rgba(20,8,0,.75) 0%, rgba(20,8,0,.35) 55%, transparent 100%)" }} />
                <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column",
                  justifyContent:"center", padding:"0 36px", maxWidth:520 }}>
                  <p style={{ color:"#fff", fontSize:24, fontWeight:800, lineHeight:1.2, marginBottom:6 }}>
                    Good food. Great mood.
                  </p>
                  <p style={{ color:"rgba(255,255,255,.85)", fontSize:13.5, marginBottom:14 }}>
                    Discover something delicious today — or just ask Genie.
                  </p>
                  <div style={{ display:"flex", gap:10 }}>
                    <button onClick={() => setDesktopTab("browse")} className="tw-btn" style={{ padding:"9px 18px", fontSize:13 }}>
                      Explore Restaurants
                    </button>
                    <button onClick={() => setDesktopTab("genie")} className="tw-btn-outline"
                      style={{ background:"#fff", borderColor:"#fff", color:"#202124", padding:"9px 18px", fontSize:13 }}>
                      Ask Genie
                    </button>
                  </div>
                </div>
              </div>
            </header>

            {/* Active tab content */}
            {desktopTab === "browse"  && browsePanel}
            {desktopTab === "genie"   && (
              <div style={{ height:"calc(100vh - 260px)", minHeight:480 }}>{geniePanel}</div>
            )}
            {desktopTab === "cart"    && cartPanel}
            {desktopTab === "profile" && (
              <div style={{ maxWidth:520 }}>
                <div className="tw-card" style={{ padding:24 }}>
                  <h3 style={{ fontWeight:700, fontSize:16, marginBottom:16 }}>Profile & Preferences</h3>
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
                    Signed in as {profile.email}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ── Right cart rail ── */}
          <div style={{ background:"#FAF9F6", borderLeft:"1px solid #ECEAE6",
            padding:20, height:"100%", overflowY:"auto" }}>
            {cartPanel}
          </div>
        </div>
      </div>

      {/* ── MOBILE / TABLET ── */}
      <div className="lg:hidden" style={{ paddingBottom:70 }}>
        {/* Mobile header */}
        <div style={{ padding:"14px 16px", background:"#fff", borderBottom:"1px solid #ECEAE6",
          display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:30, height:30, borderRadius:9,
              background:"linear-gradient(135deg,#FF6B35,#F4511E)",
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <I.SparkleWhite />
            </div>
            <span style={{ fontWeight:800, fontSize:14 }}>Twiggy + Genie</span>
          </div>
          <span style={{ fontSize:11, color:"#777", display:"flex", alignItems:"center", gap:4 }}>
            <I.MapPin /> {editProfile.city}
          </span>
        </div>

        <div style={{ padding:14 }}>
          {mobileTab === "browse"  && browsePanel}
          {mobileTab === "genie"   && (
            <div style={{ height:"calc(100vh - 175px)", minHeight:420 }}>{geniePanel}</div>
          )}
          {mobileTab === "cart"    && cartPanel}
          {mobileTab === "profile" && (
            <div className="tw-card" style={{ padding:18 }}>
              <h3 style={{ fontWeight:700, fontSize:15, marginBottom:14 }}>Profile</h3>
              <ProfileFields value={editProfile} onChange={setEditProfile} />
              <button onClick={saveProfile} className="tw-btn" style={{ width:"100%", marginTop:14, padding:"11px 0" }}>
                Save Profile
              </button>
              {profileNotice && (
                <p style={{ fontSize:12, color:"#239B70", textAlign:"center", marginTop:10 }}>
                  {profileNotice}
                </p>
              )}
              <button onClick={() => location.reload()} className="tw-btn-danger" style={{ width:"100%", marginTop:10 }}>
                <I.LogOut /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      <MobileNav activePanel={mobileTab} setActivePanel={setMobileTab} cartCount={cartCount} />
    </>
  );
}
