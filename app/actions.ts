"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PERIODS } from "@/lib/report";
import { SESSION_COOKIE, isValidSession } from "@/lib/session";

export type GenerateState = { ok: boolean; message: string };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

// Lock 2 of 3: the browser never sees the n8n URL or its secret. Only this server action calls n8n.
export async function generateReport(_prev: GenerateState, form: FormData): Promise<GenerateState> {
  // The proxy already checks the session; checking again here means this action is never callable without one.
  if (!isValidSession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/login");

  const period = String(form.get("period") ?? "ytd");
  const start = String(form.get("start") ?? "");
  const end = String(form.get("end") ?? "");
  const force = form.get("force") === "on";

  if (!PERIODS.some((p) => p.key === period)) return { ok: false, message: "Unknown period." };
  if (period === "custom" && !(ISO.test(start) && ISO.test(end) && start <= end)) {
    return { ok: false, message: "Pick a start and end date (start on or before end)." };
  }

  const url = process.env.N8N_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url || !secret) return { ok: false, message: "The report service is not configured on the server." };

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Ops-Report-Key": secret },
      body: JSON.stringify({ period, start, end, force }),
      signal: AbortSignal.timeout(120_000),
      cache: "no-store",
    });
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "TimeoutError";
    return {
      ok: false,
      message: timedOut
        ? "The report is taking longer than 2 minutes. It may still finish: reload the page in a moment."
        : "Could not reach the report service (n8n). Try again shortly.",
    };
  }

  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body?.error ?? body?.message ?? "";
    } catch {}
    const reason =
      res.status === 400 ? detail || "The period was rejected."
      : res.status === 401 || res.status === 403 ? "The report service rejected our key (check N8N_WEBHOOK_SECRET)."
      : res.status === 404 ? "The n8n workflow is not active (webhook not found)."
      : `The report run failed (HTTP ${res.status}). The reason is shown on the report below.`;
    if (res.status >= 500) redirectTo(period, start, end);
    return { ok: false, message: reason };
  }

  redirectTo(period, start, end);
}

function redirectTo(period: string, start: string, end: string): never {
  const q = new URLSearchParams({ period });
  if (period === "custom") {
    q.set("start", start);
    q.set("end", end);
  }
  q.set("t", Date.now().toString()); // forces a fresh read of Supabase
  redirect(`/?${q}`);
}
