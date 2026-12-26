const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Default request timeout. Auth endpoints can be slow on Render cold-start.
const DEFAULT_TIMEOUT_MS = 20000;   // 20 s — covers Render cold-start (≤15 s typical)
const AUTH_TIMEOUT_MS    = 30000;   // 30 s for /auth/* routes specifically

function timeoutSignal(ms) {
  return AbortSignal.timeout(ms);
}

export async function api(path, { token, body, method, timeoutMs } = {}) {
  const isAuth    = path.startsWith("/api/auth/");
  const timeout   = timeoutMs ?? (isAuth ? AUTH_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(BASE + path, {
      method: method || (body ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
      signal: timeoutSignal(timeout),
    });
  } catch (err) {
    // AbortError = timeout; TypeError = network down
    if (err.name === "AbortError" || err.name === "TimeoutError") {
      throw new Error(
        "Connecting securely — this is taking longer than usual. " +
        "The server may be starting up. Please wait a moment and try again."
      );
    }
    throw new Error("Could not reach the server. Check your connection and try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((d) => d.msg).join(", ")
      : data.detail;
    throw new Error(data.message || detail || `Request failed (${res.status})`);
  }
  return data;
}

export async function streamChat(token, payload, onEvent) {
  let res;
  try {
    res = await fetch(BASE + "/api/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
      signal: timeoutSignal(60000), // SSE streams can be long
    });
  } catch (err) {
    if (err.name === "AbortError" || err.name === "TimeoutError") {
      throw new Error("Chat timed out. Please try again.");
    }
    throw new Error("Could not connect to Genie. Check your connection.");
  }
  if (!res.ok) throw new Error(`Chat failed (${res.status})`);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    const parts = buffer.split("\n\n");
    buffer = parts.pop();
    for (const part of parts) onEvent(JSON.parse(part.slice(6)));
  }
}
