"use client";
import { useEffect, useRef, useState } from "react";
import { api, streamChat } from "../lib/api";
import Browse from "./browse";
import ProfileFields, { EMPTY } from "./profile-fields";

export default function Home() {
  const [token, setToken] = useState(null);
  const [profile, setProfile] = useState(EMPTY);
  const [creds, setCreds] = useState({ email: "", password: "" });
  const [mode, setMode] = useState("register");
  const [tab, setTab] = useState("browse");
  const [messages, setMessages] = useState([]);
  const [trace, setTrace] = useState([]);
  const [cart, setCart] = useState(null);
  const [preview, setPreview] = useState(null);
  const [order, setOrder] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const session = useRef(null);
  const end = useRef(null);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [messages]);
  useEffect(() => {
    if (!token || !order || ["DELIVERED", "CANCELLED"].includes(order.status)) return;
    const id = setInterval(async () => {
      try { setOrder(await api("/api/tools/track_order", { token, body: { order_id: order.order_id } })); } catch {}
    }, 10000);
    return () => clearInterval(id);
  }, [token, order]);

  const guard = (fn) => async (...args) => {
    setNotice("");
    try { return await fn(...args); } catch (e) { setNotice(e.message); }
  };
  const tool = async (name, args = {}, auth = token) => {
    try { return await api(`/api/tools/${name}`, { token: auth, body: args }); }
    catch (e) { setNotice(e.message); throw e; }
  };

  const signIn = guard(async (event) => {
    event.preventDefault();
    const body = mode === "register" ? { ...creds, profile } : creds;
    const { access_token } = await api(`/api/auth/${mode}`, { body });
    setProfile(await api("/api/profile", { token: access_token }));
    setCart(await tool("view_cart", {}, access_token));
    setToken(access_token);
  });

  const add = guard(async (dish_id, quantity) => {
    setCart(await tool("add_to_cart", { dish_id, quantity }));
    setPreview(null);
  });

  async function send(message) {
    if (!message.trim() || busy) return;
    setBusy(true); setNotice(""); setText("");
    setMessages((m) => [...m, { role: "you", text: message }, { role: "genie", text: "" }]);
    const append = (chunk) => setMessages((m) => [...m.slice(0, -1), { role: "genie", text: m.at(-1).text + chunk }]);
    try {
      await streamChat(token, { message, session_id: session.current }, (e) => {
        if (e.type === "session") session.current = e.session_id;
        if (e.type === "token") append(e.text);
        if (e.type === "tool_call") setTrace((t) => [...t, { name: e.name, args: e.args }]);
        if (e.type === "tool_result") {
          setTrace((t) => {
            const i = t.findIndex((x) => x.name === e.name && !x.result);
            return t.map((x, j) => (j === i ? { ...x, result: e.result } : x));
          });
          if (e.name === "place_order" && e.result.order_id) { setOrder(e.result); setPreview(null); }
          if (e.name === "cancel_order" && e.result.order_id) setOrder(e.result);
          if (e.name === "add_to_cart") setPreview(null);
        }
        if (e.type === "preview") setPreview({ ...e.preview, viaChat: true });
        if (e.type === "cart") setCart(e.cart);
        if (e.type === "error") append(e.message);
      });
    } catch (e) { setNotice(e.message); }
    setBusy(false);
  }

  const confirm = guard(async () => {
    if (preview.viaChat) {
      const large = preview.asked;
      if (preview.needs_extra_confirmation) setPreview({ ...preview, asked: true });
      return send(large ? "confirm large order" : "yes");
    }
    if (preview.needs_extra_confirmation && !preview.asked) return setPreview({ ...preview, asked: true });
    setOrder(await tool("place_order", { confirmation_id: preview.confirmation_id, confirm_over_limit: !!preview.asked }));
    setPreview(null);
    setCart(await tool("view_cart"));
  });

  if (!token) return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-4xl text-leaf">Twiggy Genie</h1>
      <p className="mb-4">Say what you feel like eating. Nothing is ordered until you confirm.</p>
      <form className="space-y-2" onSubmit={signIn}>
        <input type="email" required placeholder="Email" aria-label="Email" value={creds.email} onChange={(e) => setCreds({ ...creds, email: e.target.value })} />
        <input type="password" required minLength={8} placeholder="Password (8 characters or more)" aria-label="Password" value={creds.password} onChange={(e) => setCreds({ ...creds, password: e.target.value })} />
        {mode === "register" && <ProfileFields value={profile} onChange={setProfile} />}
        <button className="btn w-full">{mode === "register" ? "Create account" : "Log in"}</button>
      </form>
      <button className="btn-quiet mt-3" onClick={() => setMode(mode === "register" ? "login" : "register")}>
        {mode === "register" ? "I already have an account" : "Create a new account"}
      </button>
      <p role="alert" className="mt-2 text-chili">{notice}</p>
    </main>
  );

  return (
    <main className="mx-auto grid max-w-7xl gap-4 p-4 lg:grid-cols-[17rem_1fr_21rem]">
      <aside className="order-2 space-y-3 lg:order-none lg:max-h-[95vh] lg:overflow-y-auto">
        <h1 className="text-2xl text-leaf">Twiggy Genie</h1>
        <div className="flex gap-2">
          <button className="btn-quiet" aria-pressed={tab === "browse"} onClick={() => setTab("browse")}>Browse</button>
          <button className="btn-quiet" aria-pressed={tab === "profile"} onClick={() => setTab("profile")}>Profile</button>
          <button className="btn-quiet" onClick={() => location.reload()}>Log out</button>
        </div>
        {tab === "browse" ? <Browse tool={tool} add={add} /> : (
          <>
            <ProfileFields value={profile} onChange={setProfile} />
            <button className="btn w-full" onClick={guard(async () => {
              setProfile(await api("/api/profile", { token, body: profile, method: "PUT" }));
              setCart(await tool("view_cart")); setPreview(null); setNotice("Profile saved.");
            })}>Save profile</button>
          </>
        )}
      </aside>

      <section className="order-1 flex h-[85vh] flex-col rounded-lg bg-leaf p-3 lg:order-none">
        <div className="flex justify-end">
          <button className="rounded border border-white/40 px-2 py-1 text-sm text-white" disabled={busy}
            onClick={() => { session.current = null; setMessages([]); setTrace([]); setPreview(null); }}>New chat</button>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto py-2" aria-live="polite">
          {!messages.length && <p className="text-white">Try “a vegetarian dinner under 350” or “chicken biryani for two”.</p>}
          {messages.map((m, i) => (
            <p key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 ${m.role === "you" ? "ml-auto bg-marigold" : "bg-white"}`}>{m.text || "Working on it…"}</p>
          ))}
          <div ref={end} />
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input aria-label="Message Genie" placeholder="What would you like to eat?" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="rounded bg-marigold px-4 font-semibold" disabled={busy}>Send</button>
        </form>
      </section>

      <aside className="order-3 space-y-3 lg:order-none lg:max-h-[95vh] lg:overflow-y-auto">
        <p role="alert" className="text-sm text-chili">{notice}</p>
        <div className="ticket">
          <h2 className="text-xl">Your order</h2>
          {cart?.restaurant_name && <p className="text-sm">{cart.restaurant_name}, about {cart.eta_minutes} min</p>}
          {!cart?.items.length && <p className="text-sm">Nothing here yet. Ask Genie or add from a menu.</p>}
          {cart?.items.map((i) => (
            <div key={i.dish_id} className="flex justify-between gap-2 border-b border-dashed border-ink/30 py-2 text-sm">
              <span>{i.name}<em className="block text-chili">{i.blocked_because.join(", ")}</em></span>
              <span className="flex items-center gap-1">
                <button className="btn-quiet" aria-label={`Fewer ${i.name}`} onClick={() => add(i.dish_id, i.quantity - 1)}>−</button>
                {i.quantity}
                <button className="btn-quiet" aria-label={`More ${i.name}`} onClick={() => add(i.dish_id, i.quantity + 1)}>+</button>
                <b className="w-14 text-right">₹{i.line_total}</b>
              </span>
            </div>
          ))}
          {!!cart?.items.length && <p className="flex justify-between py-2 text-lg font-semibold"><span>Total</span><span>₹{cart.total}</span></p>}
          {cart?.warnings.map((w) => <p key={w} className="text-sm text-chili">{w}</p>)}
          {preview ? (
            <div className="space-y-1 text-sm">
              <p>Deliver to: {preview.address || "no address saved"}</p>
              {preview.needs_extra_confirmation && <p className="text-chili">Please check: {preview.extra_confirmation_reasons.join(" and ")}.</p>}
              <button className="btn w-full" disabled={busy} onClick={confirm}>{preview.asked ? "Confirm large order" : `Place order for ₹${preview.total}`}</button>
            </div>
          ) : !!cart?.items.length && (
            <button className="btn w-full" onClick={guard(async () => setPreview(await tool("preview_order")))}>Review order</button>
          )}
        </div>
        {order && (
          <div className="rounded bg-white p-3 text-sm">
            <h2 className="text-lg">Order {order.order_id}</h2>
            <p>{order.status.replaceAll("_", " ").toLowerCase()}, ₹{order.total}</p>
            {["PLACED", "ACCEPTED"].includes(order.status) && (
              <button className="btn-quiet" onClick={guard(async () => setOrder(await tool("cancel_order", { order_id: order.order_id })))}>Cancel order</button>
            )}
          </div>
        )}
        <div>
          <h2 className="text-lg">What Genie did</h2>
          {!trace.length && <p className="text-sm">Tool calls appear here.</p>}
          {trace.map((t, i) => (
            <details key={i} className="border-b border-leaf/20 py-1 text-sm">
              <summary>{t.name} {!t.result ? "running" : t.result.error ? "was blocked" : "done"}</summary>
              <pre className="max-h-48 overflow-auto text-xs">{JSON.stringify({ args: t.args, result: t.result }, null, 1)}</pre>
            </details>
          ))}
        </div>
      </aside>
    </main>
  );
}
