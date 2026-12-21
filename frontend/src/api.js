let accessKey = "";

export async function signIn(key) {
  const response = await fetch("/api/account", {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!response.ok) throw new Error("Check your access key and server.");
  const { owner } = await response.json();
  accessKey = key;
  return owner;
}

export async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${accessKey}` },
  });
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
