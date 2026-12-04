import { env } from "@/env";
import { ApiError, networkError, toApiError } from "./errors";

/**
 * Staff sign-in and sign-out (Better Auth on the API, mounted at /api/auth). These routes are
 * not part of the OpenAPI contract, so they use fetch directly. The API sets an HttpOnly
 * session cookie; this app never sees the token.
 */
async function post(path: string, body: unknown): Promise<Response> {
  try {
    return await fetch(`${env.apiUrl}${path}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw networkError();
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  const res = await post("/api/auth/sign-in/email", { email, password, rememberMe: true });
  if (res.ok) return;
  if (res.status === 429) throw new ApiError(429, "rate_limited", "Too many attempts. Wait a minute and try again.");
  if (res.status === 400 || res.status === 401 || res.status === 403) {
    throw new ApiError(res.status, "invalid_credentials", "Wrong email or password.");
  }
  throw toApiError(res.status, await res.json().catch(() => null));
}

export async function signOut(): Promise<void> {
  const res = await post("/api/auth/sign-out", {});
  // Already signed out is fine: the goal is no session.
  if (!res.ok && res.status !== 401) throw toApiError(res.status, await res.json().catch(() => null));
}
