let accessKey = "";

export async function signInWithKey(key) {
  const response = await fetch("/api/account", {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!response.ok) throw new Error("Check your access key and server.");
  const { owner } = await response.json();
  accessKey = key;
  return owner;
}

let passwordSession = false;

function clearSession() {
  accessKey = "";
  window.location.reload();
}

export async function authenticate(mode, username, password) {
  const response = await fetch("/api/auth/" + mode, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "Check your account details.",
    );
  accessKey = data.token;
  passwordSession = true;
  if (data.expires_in) setTimeout(clearSession, data.expires_in * 1000);
  return data.owner;
}

export async function signOut() {
  if (passwordSession) {
    await fetch("/api/auth/signout", {
      method: "POST",
      headers: { Authorization: "Bearer " + accessKey },
      keepalive: true,
      signal: AbortSignal.timeout(3000),
    }).catch(() => {});
  }
  clearSession();
}

export async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${accessKey}` },
  });
  if (response.status === 401 && accessKey) clearSession();
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({}));
    if (Array.isArray(detail)) {
      throw new Error(
        detail.map((e) => e.loc.slice(1).join(" ") + " — " + e.msg).join(". "),
      );
    }
    throw new Error(
      detail || "Request failed. Check the server and try again.",
    );
  }
  return response;
}
