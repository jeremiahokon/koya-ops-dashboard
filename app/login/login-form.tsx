"use client";

import { use, useActionState, useState } from "react";
import { ArrowRight, Check, Copy, Eye, EyeOff, FlaskConical, KeyRound, LoaderCircle, UserRound } from "lucide-react";
import { signIn, type SignInState } from "./actions";

type Demo = { user: string; password: string } | null;

export function LoginForm({ demo, nextPromise }: { demo: Demo; nextPromise: Promise<string> }) {
  const next = use(nextPromise);
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { error: "", user: "" });
  const [user, setUser] = useState(state.user);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const field =
    "h-12 w-full rounded-[4px] border border-line-strong bg-white pl-11 pr-4 text-base text-ink placeholder:text-muted/70 transition-[border-color,box-shadow] focus:border-forest-700 focus:outline-none focus:ring-4 focus:ring-forest-700/15";

  return (
    <>
      <div className="rise w-full max-w-[420px]">
        <p className="text-sm font-medium text-forest-700">Leadership access</p>
        <h2 className="mt-1 text-[32px] font-semibold leading-tight tracking-tight text-ink">Sign in to the report</h2>
        <p className="mt-2 text-[15px] text-muted">Use the login your operations lead shared with you.</p>

        <form action={action} className="mt-8 space-y-5" noValidate>
          <input type="hidden" name="next" value={next} />

          <div>
            <label htmlFor="user" className="mb-1.5 block text-sm font-medium text-ink">
              Username
            </label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" strokeWidth={1.75} />
              <input
                               id="user"
                name="user"
                autoComplete="username"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                className={field}
                placeholder="koya"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
              Password
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" strokeWidth={1.75} />
              <input
                               id="password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${field} pr-12`}
                placeholder="••••••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-[4px] text-muted hover:bg-paper hover:text-ink"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="size-[18px]" strokeWidth={1.75} /> : <Eye className="size-[18px]" strokeWidth={1.75} />}
              </button>
            </div>
          </div>

          {state.error && (
            <p role="alert" className="rounded-[4px] bg-bad-surface px-3.5 py-2.5 text-sm text-bad-strong">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="group flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-forest-900 text-base font-semibold text-white transition-colors hover:bg-forest-800 disabled:opacity-70"
          >
            {pending ? (
              <>
                <LoaderCircle className="size-[18px] animate-spin" /> Signing in…
              </>
            ) : (
              <>
                Open the dashboard <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <p className="mt-8 text-xs text-muted">Sessions last 12 hours. Data covers January 2025 to June 2026.</p>
      </div>

      {demo && (
        <aside
          aria-label="Test login details"
          className="rise fixed bottom-4 right-4 z-10 w-[calc(100%-2rem)] max-w-[300px] overflow-hidden rounded-[4px] border border-line bg-white shadow-[0_12px_40px_-12px_rgb(2_53_38/0.35)] sm:bottom-6 sm:right-6"
          style={{ animationDelay: "0.25s" }}
        >
          <div className="flex items-center gap-2 bg-warn-surface px-4 py-2.5 text-[13px] font-semibold text-warn-strong">
            <FlaskConical className="size-4" strokeWidth={2} /> Test deployment
          </div>
          <div className="space-y-2 p-3">
            <DemoRow label="Username" value={demo.user} shown={demo.user} />
            <DemoRow label="Password" value={demo.password} shown="••••••••" />
            <p className="px-1 pt-1 text-xs text-muted">Copy each value, then paste it into the form.</p>
          </div>
        </aside>
      )}
    </>
  );
}

function DemoRow({ label, value, shown }: { label: string; value: string; shown: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="flex min-h-11 items-center gap-3 rounded-[4px] border border-line bg-paper py-1 pl-3 pr-1">
      <span className="w-[4.5rem] shrink-0 text-xs text-muted">{label}</span>
      <span className="num min-w-0 flex-1 truncate text-sm font-medium text-ink" aria-label={label === "Password" ? "Password hidden" : undefined}>
        {shown}
      </span>
      <button
        type="button"
        onClick={copy}
        className={`grid size-9 shrink-0 place-items-center rounded-[4px] transition-colors ${copied ? "bg-good-surface text-good-strong" : "text-muted hover:bg-white hover:text-forest-900"}`}
        aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
        title={copied ? "Copied" : `Copy ${label.toLowerCase()}`}
      >
        {copied ? <Check className="size-4" strokeWidth={2.25} /> : <Copy className="size-4" strokeWidth={1.75} />}
      </button>
      <span className="sr-only" role="status">{copied ? `${label} copied to clipboard` : ""}</span>
    </div>
  );
}
