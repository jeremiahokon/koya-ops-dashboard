"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarRange, LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import { generateReport, type GenerateState } from "./actions";

const PERIODS = [
  { key: "last_30", label: "Last 30 days" },
  { key: "last_90", label: "Last 90 days" },
  { key: "ytd", label: "Year to date" },
  { key: "custom", label: "Custom" },
];

export function PeriodPicker(props: { period: string; start: string; end: string; hasReport: boolean }) {
  const router = useRouter();
  const [period, setPeriod] = useState(props.period);
  const [state, action, pending] = useActionState<GenerateState, FormData>(generateReport, { ok: true, message: "" });

  const date =
    "h-11 rounded-[4px] border border-white/15 bg-white/5 px-3 text-base text-white [color-scheme:dark] focus:border-mint focus:outline-none";

  return (
    <form action={action} className="flex flex-wrap items-center gap-3" aria-busy={pending}>
      <fieldset className="flex flex-wrap gap-1 rounded-[4px] bg-forest-950/60 p-1 ring-1 ring-white/10" disabled={pending}>
        <legend className="sr-only">Reporting period</legend>
        {PERIODS.map((p) => {
          const on = period === p.key;
          return (
            <label
              key={p.key}
              className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-[4px] px-3.5 text-sm font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-mint ${
                on ? "bg-mint text-forest-900" : "text-white/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <input
                type="radio"
                name="period"
                value={p.key}
                checked={on}
                onChange={() => {
                  setPeriod(p.key);
                  if (p.key !== "custom") router.push(`/?period=${p.key}`);
                }}
                className="sr-only"
              />
              {p.key === "custom" && <CalendarRange className="size-4" strokeWidth={1.75} />}
              {p.label}
            </label>
          );
        })}
      </fieldset>

      {period === "custom" && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-white/60">
          <label htmlFor="start" className="sr-only">From</label>
          <input id="start" type="date" name="start" defaultValue={props.start} min="2025-01-01" max="2026-06-30" required className={date} />
          <span aria-hidden>→</span>
          <label htmlFor="end" className="sr-only">To</label>
          <input id="end" type="date" name="end" defaultValue={props.end} min="2025-01-01" max="2026-06-30" required className={date} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
        <label
          htmlFor="force"
          className="flex h-10 cursor-pointer items-center gap-2 rounded-[4px] px-2 text-sm text-white/70 hover:text-white"
          title="Ask Claude again even if the numbers have not changed"
        >
          <input id="force" type="checkbox" name="force" disabled={pending} className="size-4 accent-[#a8e6c4]" />
          <Sparkles className="size-4 text-mint" strokeWidth={1.75} /> Re-run AI analysis
        </label>

        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center gap-2 rounded-[4px] bg-white px-5 text-sm font-semibold text-forest-900 shadow-[0_6px_20px_-8px_rgb(168_230_196/0.6)] transition-colors hover:bg-mint disabled:cursor-wait disabled:bg-mint"
        >
          {pending ? (
            <>
              <LoaderCircle className="size-4 animate-spin" /> Generating… about 30 s
            </>
          ) : (
            <>
              <RefreshCw className="size-4" strokeWidth={2} /> {props.hasReport ? "Refresh report" : "Generate report"}
            </>
          )}
        </button>
      </div>

      {pending && (
        <p className="w-full text-xs text-white/60" role="status">
          Reading Google Sheets, Airtable and the People API, recalculating every KPI, then asking Claude if anything changed.
        </p>
      )}
      {!state.ok && state.message && (
        <p role="alert" className="w-full rounded-[4px] bg-bad-surface px-3.5 py-2.5 text-sm text-bad-strong">
          {state.message}
        </p>
      )}
    </form>
  );
}
