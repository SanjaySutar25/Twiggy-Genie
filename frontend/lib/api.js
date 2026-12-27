const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Request timeouts (ms). Auth allows extra headroom for cold starts without
// leaving the sign-in screen stuck indefinitely.
const DEFAULT_TIMEOUT_MS = 15000;
const AUTH_TIMEOUT_MS    = 20000;

function withTimeout(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("timeout")), ms);
  return {
    signal: controller.signal,
    clear: () => clearTimeout(timer),
  };
}

export async function api(path, { token, body, method, timeoutMs } = {}) {
  const isAuth  = path.startsWith("/api/auth/");
  const timeout = timeoutMs ?? (isAuth ? AUTH_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);
  const { signal, clear } = withTimeout(timeout);

  let res;
  try {
    res = await fetch(BASE + path, {
      method: method || (body ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError" || err?.name === "TimeoutError") {
      throw new Error(
        isAuth
          ? "Sign-in timed out. The server may still be waking up — please try again."
          : "Request timed out. Please try again."
      );
    }
    throw new Error("Could not reach the server. Check your connection and try again.");
  } finally {
    clear();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((d) => d.msg).join(", ")
      : data.detail;
    if (res.status === 503) {
      throw new Error(
        data.message ||
          detail ||
          "The server or database is temporarily unavailable. Please try again shortly."
      );
    }
    if (res.status === 401 && path === "/api/auth/login") {
      throw new Error(data.message || detail || "Wrong email or password.");
    }
    throw new Error(data.message || detail || `Request failed (${res.status})`);
  }
  return data;
}

export async function apiUpload(path, { token, file, fieldName = "file", timeoutMs = 30000 } = {}) {
  const { signal, clear } = withTimeout(timeoutMs);
  const form = new FormData();
  form.append(fieldName, file);

  let res;
  try {
    res = await fetch(BASE + path, {
      method: "POST",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: form,
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError" || err?.name === "TimeoutError") {
      throw new Error("Photo upload timed out. Please try a smaller image or try again.");
    }
    throw new Error("Could not reach the server. Check your connection and try again.");
  } finally {
    clear();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((d) => d.msg).join(", ")
      : data.detail;
    if (res.status === 404 && path.endsWith("/photo")) {
      throw new Error(
        data.message ||
          detail ||
          "Photo upload endpoint not found (404). Make sure the backend service is deployed with the latest code."
      );
    }
    throw new Error(data.message || detail || `Upload failed (${res.status})`);
  }
  return data;
}

export async function streamChat(token, payload, onEvent) {
  const { signal, clear } = withTimeout(60000);
  let res;
  try {
    res = await fetch(BASE + "/api/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError" || err?.name === "TimeoutError") {
      throw new Error("Chat timed out. Please try again.");
    }
    throw new Error("Could not connect to Genie. Check your connection.");
  } finally {
    clear();
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || data.detail || `Chat failed (${res.status})`);
  }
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
