
export class SignInRequired extends Error {}

const base = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

const active = new Map<
  string,
  Promise<unknown>
>();

function invalidate(path: string, method: string, body?: object) {
  const tutor = "/study/discovery/tutor";
  if (method === "POST" && (path === tutor || path === "/study/ask")) {
    if (path !== tutor || !body || !("plan" in body)) {
      active.delete("private:" + tutor);
      active.delete("private:/study/ask");
    }
    return;
  }
  for (const key of active.keys()) {
    if (key === "public:/auth/token" && path.startsWith("/study/notices/notifications/")) continue;
    active.delete(key);
  }
}

export async function api<T = unknown>(
  path: string,
  body?: object,
  secured = false,
  method = body ? "POST" : "GET",
  cancel?: AbortSignal
): Promise<T> {

  if (
    method !== "GET" ||
    body ||
    typeof window === "undefined"
  ) {
    invalidate(path, method, body);
    try {
      return await send<T>(path, body, secured, method, cancel);
    } finally {
      invalidate(path, method, body);
    }
  }

  const key =
    (
      secured
        ? "private:"
        : "public:"
    ) + path;

  const existing = active.get(key);

  if (existing) {
    return existing as Promise<T>;
  }

  const task = send<T>(
    path,
    undefined,
    secured,
    method
  );

  active.set(key, task);

  try {
    return await task;
  } finally {
    if (active.get(key) === task) {
      active.delete(key);
    }
  }
}

async function send<T>(
  path: string,
  body: object | undefined,
  secured: boolean,
  method: string,
  cancel?: AbortSignal
): Promise<T> {
  const headers = new Headers();

  if (body) {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  if (secured) {
    const auth = await api<{
      token: string;
    }>("/auth/token");

    if (!auth?.token) {
      throw Error(
        "Please sign in again."
      );
    }

    headers.set(
      "Authorization",
      "Bearer " + auth.token
    );
  }

  const controller =
    new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    path === "/study/ask" ? 45000 : method === "GET" && !secured ? 90000 : 25000
  );

  let response: Response;
  let text: string;

  try {
    response = await fetch(
      base + path,
      {
        method,
        headers,

        credentials: "include",

        cache: "no-store",

        body: JSON.stringify(body),

        signal: cancel ? AbortSignal.any([cancel, controller.signal]) : controller.signal,
      }
    );

    text = await response.text();
  } catch {
    if (controller.signal.aborted) {
      throw Error(
        "Request timed out. Check your connection."
      );
    }

    throw Error(
      "Cannot reach the server. Check your connection."
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const code = response.status;
    if (
      (path.startsWith("/admin/academics/") ||
        /^\/admin\/notice-board\/[a-f0-9]{24}$/i.test(path)) &&
      [400, 404, 409].includes(code)
    ) {
      let message = "";

      try {
        message = JSON.parse(text)?.error;
      } catch {}

      throw Error(
        (typeof message === "string" && message) ||
        (path.startsWith("/admin/notice-board/")
          ? "Refresh notices and check the draft."
          : "Refresh and check the academic record.")
      );
    }

    if (code === 401) {
      throw new SignInRequired(
        path === "/auth/sign-in/email"
          ? "Check your email and password."
          : "Please sign in again."
      );
    }

    if (code === 403) {
      throw Error(
        "Access denied. Check your account permissions."
      );
    }

    if (
      code === 409 &&
      method === "PATCH" &&
      path.startsWith("/admin/students/")
    ) {
      throw Error(
        "Student record changed. Refresh before reviewing again."
      );
    }

    if (code === 409) {
      throw Error(
        path === "/student/apply" ? "Student ID or application already in use."
          : "This item has changed. Refresh and review it before trying again."
      );
    }

    if (code === 413) throw Error("The upload is too large. Choose a smaller file.");
    if ([502, 503, 504].includes(code)) {
      throw Error("The service is temporarily unavailable. Please try again shortly.");
    }

    if (code === 429) {
      throw Error(
        "Too many requests. Please wait before retrying."
      );
    }

    if (code >= 500) {
      throw Error(
        "Server unavailable. Try again shortly."
      );
    }

    if (path === "/auth/sign-up/email") {
      throw Error(
        "Could not register. If you already have an account, sign in."
      );
    }

    throw Error(
      "Request failed. Check your details and try again."
    );
  }

  if (
    !text &&
    response.status === 204
  ) {
    return null as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw Error(
      "Unexpected server response. Please retry."
    );
  }
}
