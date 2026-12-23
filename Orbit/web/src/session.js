import "./style.css";
let token;
export const today = (offset = 0) => {
  const now = new Date();
  now.setDate(now.getDate() + offset);
  return new Date(now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
export const dateLabel = (date) =>
  new Date(date + "T12:00:00").toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: date.slice(0, 4) === today().slice(0, 4) ? undefined : "numeric",
  });
let timer;
export function warn(message) {
  const el = document.querySelector("#error");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 5000);
}
export async function api(path, method = "GET", data) {
  const form = data instanceof URLSearchParams;
  const response = await fetch(path, {
    method,
    headers: {
      "X-CSRF-TOKEN": token || "",
      ...(!form && data ? { "Content-Type": "application/json" } : {}),
    },
    body: form ? data : JSON.stringify(data),
  });
  if (!response.ok) {
    if ([401, 403].includes(response.status) && path !== "/login") {
      location.reload();
      throw Error("Session expired");
    }
    throw Error(
      {
        400: "Check the required fields and lengths.",
        401: "Check your username and password.",
        409: "Username already taken.",
      }[response.status] || "Request failed. Please try again.",
    );
  }
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}
export const list = () => api("/api/items");
export const save = (item) =>
  api(
    "/api/items" + (item.id ? "/" + item.id : ""),
    item.id ? "PUT" : "POST",
    item,
  );
export const remove = (id) => api("/api/items/" + id, "DELETE");
async function session() {
  const state = await api("/api/session");
  token = state.token;
  return state.user;
}
export async function start(seed, render) {
  const user = await session();
  const auth = document.querySelector("#auth"),
    out = document.querySelector("#out");
  if (user) {
    document.querySelector("#account").textContent = user.startsWith("demo_")
      ? "Demo workspace"
      : user;
    out.hidden = false;
    out.onclick = async () => {
      await api("/logout", "POST");
      location.reload();
    };
    return render();
  }
  auth.hidden = false;
  async function enter(credentials, create, demo) {
    const buttons = auth.querySelectorAll("button");
    buttons.forEach((b) => (b.disabled = true));
    try {
      if (create) await api("/api/register", "POST", credentials);
      await api("/login", "POST", new URLSearchParams(credentials));
      if (demo) {
        await session();
        await Promise.all(seed.map(save));
      }
      location.reload();
    } catch (e) {
      warn(e.message);
      buttons.forEach((b) => (b.disabled = false));
    }
  }
  auth.onsubmit = (e) => {
    e.preventDefault();
    enter(Object.fromEntries(new FormData(auth)), !!e.submitter?.value, false);
  };
  document.querySelector("#demo").onclick = () => {
    const random = () =>
      Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
    enter({ username: "demo_" + random(), password: random() }, true, true);
  };
}
