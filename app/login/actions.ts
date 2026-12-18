"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, checkCredentials, createSessionToken } from "@/lib/session";

export type SignInState = { error: string; user: string };

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const user = String(form.get("user") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/");

  if (!user || !password) return { error: "Enter your username and password.", user };
  if (!checkCredentials(user, password)) {
    await new Promise((r) => setTimeout(r, 400)); // slow down guessing a little
    return { error: "That username and password don't match.", user };
  }

  const { token, expires } = createSessionToken(user);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
  // Only same-site paths, never an absolute URL from the query string.
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
