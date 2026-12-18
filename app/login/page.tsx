import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { Wordmark } from "../wordmark";

export const metadata: Metadata = { title: "Sign in · Koya Ops Report" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: SP }) {
  // Test deployments only: SHOW_DEMO_CREDENTIALS=true prints the login on the screen.
  const demo =
    process.env.SHOW_DEMO_CREDENTIALS === "true" && process.env.DASHBOARD_USER && process.env.DASHBOARD_PASSWORD
      ? { user: process.env.DASHBOARD_USER, password: process.env.DASHBOARD_PASSWORD }
      : null;

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <BrandPanel />
      <section className="on-light relative flex items-center justify-center px-5 py-12 sm:px-10">
        <Suspense fallback={<div className="h-[420px] w-full max-w-[420px]" />}>
          <LoginForm demo={demo} nextPromise={searchParams.then((sp) => (Array.isArray(sp.next) ? sp.next[0] : sp.next) ?? "/")} />
        </Suspense>
      </section>
    </main>
  );
}

function BrandPanel() {
  return (
    <section className="grain on-dark relative flex flex-col justify-between overflow-hidden px-6 py-8 text-white sm:px-10 lg:min-h-dvh lg:py-12">
      <Wordmark />

      <div className="my-10 max-w-[30rem] lg:my-0">
        <h1 className="text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.1] tracking-tight text-white">
          The whole company on one page, <span className="text-mint">explained.</span>
        </h1>
        <p className="mt-5 max-w-[26rem] text-[17px] leading-relaxed text-white/70">
          Sales, project delivery and people numbers, recalculated from the source systems and summarised by Claude for
          the leadership meeting.
        </p>
      </div>

      <ReportSketch />
    </section>
  );
}

// A quiet drawing of the report itself: three department columns rising out of the panel.
function ReportSketch() {
  const cols = [
    { name: "Sales", bars: [62, 80, 48, 92] },
    { name: "Delivery", bars: [70, 44, 58, 36] },
    { name: "People", bars: [40, 56, 74, 88] },
  ];
  return (
    <div aria-hidden className="pointer-events-none -mb-8 hidden gap-3 sm:grid sm:grid-cols-3 lg:-mb-12">
      {cols.map((c, i) => (
        <div
          key={c.name}
          className="rounded-t-[4px] border border-b-0 border-white/10 bg-white/[0.04] p-4 backdrop-blur-[1px]"
          style={{ transform: `translateY(${i === 1 ? 0 : 18}px)` }}
        >
          <p className="text-xs font-medium text-white/55">{c.name}</p>
          <div className="mt-4 flex h-28 items-end gap-2">
            {c.bars.map((h, j) => (
              <span
                key={j}
                className={`flex-1 rounded-t-[4px] ${j === c.bars.length - 1 ? "bg-mint" : "bg-white/15"}`}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
