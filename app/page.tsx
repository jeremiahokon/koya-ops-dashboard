import { Suspense } from "react";
import { AlertTriangle, BriefcaseBusiness, ChevronDown, CircleCheck, CircleX, ClipboardCheck, Database, Handshake, LoaderCircle, LogOut, Sparkles, UsersRound } from "lucide-react";
import { getReport, readSelection, type Report, type DqRecord } from "@/lib/report";
import { PeriodPicker } from "./period-picker";
import { signOut } from "./login/actions";
import { Wordmark } from "./wordmark";
import { Bars, Delta, Kpi, SeverityPill, fmt, fmtDate, fmtDateTime, type Kind } from "./ui";

type Row = Record<string, number> & { lead_source: string; team: string; owner: string; department: string };
type Metrics = Record<string, number | null | undefined> & {
  sales_revenue_by_source?: Row[];
  delivery_load_by_team?: Row[];
  people_by_department?: Row[];
};
type SP = Promise<Record<string, string | string[] | undefined>>;

const band = "px-[max(5vw,16px)]";
const wrap = "mx-auto w-full max-w-[1240px]";

export default function Page({ searchParams }: { searchParams: SP }) {
  return (
    <main className="min-h-dvh">
      <Suspense fallback={<HeaderShell />}>
        <ReportView searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function TopBar() {
  return (
    <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 pb-6 pt-5`}>
      <Wordmark />
      <form action={signOut}>
        <button className="inline-flex h-10 items-center gap-2 rounded-[4px] px-3 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white">
          <LogOut className="size-4" strokeWidth={1.75} /> Sign out
        </button>
      </form>
    </div>
  );
}

function HeaderShell() {
  return (
    <header className={`grain on-dark ${band} pb-14 text-white`}>
      <TopBar />
      <div className={`${wrap} flex items-center gap-3 py-16 text-white/70`}>
        <LoaderCircle className="size-5 animate-spin" /> Loading the latest report…
      </div>
    </header>
  );
}

async function ReportView({ searchParams }: { searchParams: SP }) {
  const sel = readSelection(await searchParams);
  let report: Report | null = null;
  let loadError = "";
  if (sel.valid && sel.key) {
    try {
      report = await getReport(sel.key);
    } catch (e) {
      loadError = e instanceof Error ? e.message : String(e);
    }
  }
  const m = (report?.metrics ?? {}) as Metrics;
  const ins = report?.insights ?? null;
  const dq = report?.dq_warnings ?? {};
  const has = !!report?.metrics;

  const [headline, rest] = splitSummary(ins?.executive_summary);

  return (
    <>
      {/* Dark band: controls, the finding, and the four numbers leadership asks for first */}
      <header className={`grain on-dark ${band} text-white`}>
        <TopBar />
        <div className={`${wrap} pb-10`}>
          <PeriodPicker period={sel.period} start={sel.start} end={sel.end} hasReport={has} />
          <RunStatus report={report} />
          {loadError && <p className="mt-3 rounded-[4px] bg-bad-surface px-3.5 py-2.5 text-sm text-bad-strong">{loadError}</p>}
        </div>

        {has && report ? (
          <div className={`${wrap} rise grid gap-x-12 gap-y-10 pb-14 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]`}>
            <div>
              <p className="text-sm text-white/60">
                {report.period_label} · {fmtDate(report.period_start)} – {fmtDate(report.period_end)}
                <span className="text-white/40"> · vs {fmtDate(report.previous_start, false)} – {fmtDate(report.previous_end)}</span>
              </p>
              <h1
                className={`mt-3 font-semibold leading-[1.15] tracking-tight text-white ${
                  (headline || "").length > 140 ? "text-[clamp(1.4rem,2.2vw,1.85rem)]" : "text-[clamp(1.7rem,3vw,2.4rem)]"
                }`}
              >
                {headline || `Revenue won ${fmt(m.sales_revenue_won, "money")}, on-time delivery ${fmt(m.delivery_on_time_rate, "rate")}.`}
              </h1>
              {rest && <p className="mt-5 max-w-[62ch] text-[16.5px] leading-relaxed text-white/75">{rest}</p>}
              {ins ? (
                <p className="mt-5 inline-flex flex-wrap items-center gap-2 text-xs text-white/55">
                  <Sparkles className="size-3.5 text-mint" /> Written by {report.model ?? "Claude"} from the numbers below
                  <span className="rounded-[4px] bg-white/10 px-2 py-0.5 text-white/75">confidence: {ins.confidence}</span>
                </p>
              ) : (
                <p className="mt-5 rounded-[4px] bg-warn-surface px-3.5 py-2.5 text-sm text-warn-strong">
                  AI insights aren&apos;t available for this run ({report.last_error ?? report.ai_status}). Every number below is complete.
                </p>
              )}
            </div>

            <div className="space-y-4 self-start">
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[4px] border border-white/10 bg-white/10">
                <Hero label="Revenue won" value={m.sales_revenue_won} prev={m.sales_prev_revenue_won} kind="money" />
                <Hero label="Win rate" value={m.sales_win_rate} prev={m.sales_prev_win_rate} kind="rate" />
                <Hero label="On-time delivery" value={m.delivery_on_time_rate} prev={m.delivery_prev_on_time_rate} kind="rate" />
                <Hero label="Active headcount" value={m.people_active_headcount} prev={m.people_headcount_at_start} kind="count" prevLabel="since period start" />
              </dl>
              <TopRisk risks={ins?.risks ?? []} />
            </div>
          </div>
        ) : (
          <EmptyHero custom={sel.period === "custom" && !sel.valid} />
        )}
      </header>

      {has && report && (
        <div className={`${band} on-light py-12`}>
          <div className={`${wrap} space-y-12`}>
            <Department
              icon={<Handshake className="size-5" strokeWidth={1.75} />}
              title="Sales"
              note={ins?.department_insights?.sales}
              kpis={
                <>
                  <Kpi label="Total leads" value={m.sales_total_leads} prev={m.sales_prev_total_leads} kind="count" />
                  <Kpi label="Closed won" value={m.sales_closed_won} prev={m.sales_prev_closed_won} kind="count" hint={`${fmt(m.sales_closed_lost, "count")} lost`} />
                  <Kpi label="Pipeline value" value={m.sales_pipeline_value} kind="money" hint={`${fmt(m.sales_open_deals, "count")} open deals`} />
                  <Kpi label="Cost per lead" value={m.sales_cost_per_lead} kind="money" hint={`${fmt(m.sales_marketing_spend, "money")} spend · ${m.sales_revenue_per_marketing_dollar ?? "–"}× return`} />
                </>
              }
              chart={
                <Bars
                  title="Revenue won by lead source"
                  kind="money"
                  rows={(m.sales_revenue_by_source ?? []).map((r) => ({ label: r.lead_source, value: r.revenue_won ?? 0, note: `${r.deals_won ?? 0} won` }))}
                />
              }
            />

            <Department
              icon={<BriefcaseBusiness className="size-5" strokeWidth={1.75} />}
              title="Project delivery"
              note={ins?.department_insights?.delivery}
              kpis={
                <>
                  <Kpi label="Active projects" value={m.delivery_active_projects} kind="count" hint={`${fmt(m.delivery_blocked_projects, "count")} blocked now`} />
                  <Kpi label="Completed" value={m.delivery_completed_projects} prev={m.delivery_prev_completed_projects} kind="count" />
                  <Kpi label="Average delay" value={m.delivery_avg_delay_days} prev={m.delivery_prev_avg_delay_days} kind="days" goodWhenDown hint="late projects" />
                  <Kpi label="Over budget" value={m.delivery_over_budget_projects} prev={m.delivery_prev_over_budget_projects} kind="count" goodWhenDown hint={`${fmt(m.delivery_budget_variance, "money", true)} variance`} />
                </>
              }
              chart={
                <Bars
                  title="Delay days by team"
                  kind="count"
                  tone="bad"
                  unit="days"
                  rows={[...(m.delivery_load_by_team ?? [])]
                    .sort((a, b) => (b.total_delay_days ?? 0) - (a.total_delay_days ?? 0))
                    .map((r) => ({ label: `${r.team} · ${r.owner}`, value: r.total_delay_days ?? 0, note: `${r.late ?? 0} late · ${r.over_budget ?? 0} over` }))}
                />
              }
            />

            <Department
              icon={<UsersRound className="size-5" strokeWidth={1.75} />}
              title="People ops"
              note={ins?.department_insights?.people}
              kpis={
                <>
                  <Kpi label="New hires" value={m.people_new_hires} prev={m.people_prev_new_hires} kind="count" hint={`${fmt(m.people_applications, "count")} applications`} />
                  <Kpi label="Exits" value={m.people_exits} prev={m.people_prev_exits} kind="count" goodWhenDown />
                  <Kpi label="Attrition rate" value={m.people_attrition_rate} prev={m.people_prev_attrition_rate} kind="rate" goodWhenDown />
                  <Kpi label="Time to hire" value={m.people_time_to_hire_days} prev={m.people_prev_time_to_hire_days} kind="days" goodWhenDown hint={`offer in ${fmt(m.people_offer_acceptance_days, "days")}`} />
                </>
              }
              chart={
                <Bars
                  title="Headcount by department"
                  kind="count"
                  rows={(m.people_by_department ?? []).map((r) => ({ label: r.department, value: r.active_headcount ?? 0, note: `+${r.new_hires ?? 0} / −${r.exits ?? 0}` }))}
                />
              }
            />

            {ins && <RisksAndActions risks={ins.risks} actions={ins.recommended_actions} />}

            <DataQuality periodWarnings={dq.period_warnings ?? []} aiWarnings={ins?.data_quality_warnings ?? []} records={dq.records ?? []} notes={dq.method_notes ?? []} />

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-muted">
              <span>Sources: Google Sheets (sales), Airtable (delivery), People Ops API · calculated in n8n, stored in Supabase.</span>
              <span>Data runs to 30 Jun 2026.</span>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}

function Hero({ label, value, prev, kind, prevLabel }: { label: string; value: unknown; prev: unknown; kind: Kind; prevLabel?: string }) {
  return (
    <div className="bg-forest-950/55 px-5 py-5">
      <dt className="text-[13px] text-white/60">{label}</dt>
      <dd className="num mt-2 text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold leading-none tracking-tight text-white">{fmt(value, kind)}</dd>
      <dd className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/50">
        <Delta cur={value} prev={prev} kind={kind} tone="dark" />
        <span>{prevLabel ?? "vs previous"}</span>
      </dd>
    </div>
  );
}

// The single most urgent risk, lifted into the first screen so it is read before anything else.
function TopRisk({ risks }: { risks: Ins["risks"] }) {
  const order = { high: 0, medium: 1, low: 2 } as const;
  const top = [...risks].sort((a, b) => order[a.severity] - order[b.severity])[0];
  if (!top) return null;
  return (
    <a href="#risks" className="group block rounded-[4px] border border-white/10 bg-white/[0.06] p-4 transition-colors hover:bg-white/[0.1]">
      <p className="flex items-center gap-2 text-xs text-white/60">
        <AlertTriangle className={`size-3.5 ${top.severity === "high" ? "text-[#ffb3a3]" : "text-[#ffd79a]"}`} />
        Top risk · {top.department} · {top.severity}
      </p>
      <p className="mt-1.5 font-semibold leading-snug text-white">{top.title}</p>
      <p className="mt-1 line-clamp-2 text-sm text-white/65">{top.evidence}</p>
      <p className="mt-2 text-xs font-medium text-mint group-hover:underline">
        See all {risks.length} risks and next steps ↓
      </p>
    </a>
  );
}

function EmptyHero({ custom }: { custom: boolean }) {
  return (
    <div className={`${wrap} pb-16`}>
      <div className="rounded-[4px] border border-dashed border-white/20 px-6 py-12 text-center">
        <ClipboardCheck className="mx-auto size-8 text-mint" strokeWidth={1.5} />
        <p className="mt-4 text-2xl font-semibold tracking-tight text-white">{custom ? "Pick a date range to begin." : "No report for this period yet."}</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-white/65">
          {custom
            ? "Choose a start and end date between Jan 2025 and Jun 2026, then generate the report."
            : "Press Generate report. n8n pulls all three sources, calculates every KPI and asks Claude to explain them: about 30 seconds."}
        </p>
      </div>
    </div>
  );
}

function RunStatus({ report }: { report: Report | null }) {
  if (!report) return null;
  const s = report.last_run_status;
  const map: Record<string, { cls: string; icon: React.ReactNode; text: string }> = {
    success: { cls: "text-white/60", icon: <CircleCheck className="size-3.5 text-mint" />, text: "Up to date" },
    running: { cls: "text-white/80", icon: <LoaderCircle className="size-3.5 animate-spin text-mint" />, text: "A run is in progress" },
    partial: { cls: "text-[#ffd79a]", icon: <AlertTriangle className="size-3.5" />, text: "Partly complete" },
    failed: { cls: "text-[#ffb3a3]", icon: <CircleX className="size-3.5" />, text: "Last run failed" },
  };
  const v = map[s ?? ""] ?? map.success;
  return (
    <p className={`mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${v.cls}`}>
      {v.icon}
      <span className="font-medium">{v.text}</span>
      {report.last_run_at && <span>· run {fmtDateTime(report.last_run_at)}</span>}
      {report.ai_status && <span className="text-white/45">· {report.ai_status}</span>}
      {(s === "failed" || s === "partial") && report.last_error && <span>· {report.last_error}. Showing the last good report.</span>}
    </p>
  );
}

function Department({ icon, title, note, kpis, chart }: { icon: React.ReactNode; title: string; note?: string; kpis: React.ReactNode; chart: React.ReactNode }) {
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      <div>
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-[4px] bg-forest-900 text-mint">{icon}</span>
          <h2 className="text-[22px] font-semibold tracking-tight">{title}</h2>
        </div>
        {note && <p className="mt-4 text-[15px] leading-relaxed text-ink/80">{note}</p>}
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{kpis}</div>
        {chart}
      </div>
    </section>
  );
}

type Ins = NonNullable<Report["insights"]>;

function RisksAndActions({ risks, actions }: { risks: Ins["risks"]; actions: Ins["recommended_actions"] }) {
  return (
    <section id="risks" className="grid scroll-mt-6 gap-6 border-t border-line pt-12 lg:grid-cols-2">
      <div>
        <h2 className="text-[22px] font-semibold tracking-tight">Risks to watch</h2>
        {risks.length === 0 ? (
          <p className="mt-4 text-[15px] text-muted">No meaningful risks were found for this period.</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {risks.map((r, i) => (
              <li key={i} className="rounded-[4px] border border-line bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityPill level={r.severity} />
                  <span className="text-xs text-muted">{r.department}</span>
                </div>
                <p className="mt-2 font-semibold text-ink">{r.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{r.evidence}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h2 className="text-[22px] font-semibold tracking-tight">What to do next</h2>
        {actions.length === 0 ? (
          <p className="mt-4 text-[15px] text-muted">No action needed this period.</p>
        ) : (
          <ol className="mt-5 space-y-3">
            {actions.map((a, i) => (
              <li key={i} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 rounded-[4px] bg-forest-900 p-4 text-white">
                <span className="num grid size-8 place-items-center rounded-[4px] bg-mint text-sm font-semibold text-forest-900">{i + 1}</span>
                <div>
                  <p className="font-semibold leading-snug">{a.action}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/70">
                    <span className="mr-1.5 rounded-[4px] bg-white/10 px-2 py-0.5 text-xs text-mint">{a.owner}</span>
                    {a.why}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function DataQuality({ periodWarnings, aiWarnings, records, notes }: { periodWarnings: string[]; aiWarnings: string[]; records: DqRecord[]; notes: string[] }) {
  const inPeriod = records.filter((r) => r.in_period);
  const other = records.filter((r) => !r.in_period);
  const extra = aiWarnings.filter((w) => !periodWarnings.includes(w));
  return (
    <section className="rounded-[4px] border border-warn/30 bg-warn-surface/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-[20px] font-semibold tracking-tight">
          <Database className="size-5 text-warn-strong" strokeWidth={1.75} /> Data quality
        </h2>
        <span className="num rounded-[4px] bg-white px-3 py-1 text-xs font-medium text-warn-strong">
          {inPeriod.length} flagged in this period · {other.length} outside it
        </span>
      </div>
      {periodWarnings.length === 0 && inPeriod.length === 0 ? (
        <p className="mt-3 text-[15px]">No data-quality issues affect this period.</p>
      ) : (
        <ul className="mt-4 space-y-2 text-[15px]">
          {periodWarnings.map((w) => (
            <li key={w} className="flex gap-2.5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
              {w}
            </li>
          ))}
          {extra.map((w) => (
            <li key={w} className="flex gap-2.5 text-muted">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-warn" />
              {w}
            </li>
          ))}
        </ul>
      )}
      {records.length > 0 && (
        <details className="group mt-5 rounded-[4px] border border-warn/20 bg-white">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-[4px] px-4 text-sm font-medium text-ink transition-colors hover:bg-paper [&::-webkit-details-marker]:hidden">
            <span>Flagged source records ({records.length})</span>
            <span className="flex items-center gap-1.5 text-xs font-normal text-muted">
              <span className="group-open:hidden">Show</span>
              <span className="hidden group-open:inline">Hide</span>
              <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" aria-hidden />
            </span>
          </summary>
          <div className="overflow-x-auto px-4 pb-4">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2 pr-4 font-medium">Source</th>
                  <th className="py-2 pr-4 font-medium">Record</th>
                  <th className="py-2 pr-4 font-medium">Issue</th>
                  <th className="py-2 font-medium">In period</th>
                </tr>
              </thead>
              <tbody>
                {[...inPeriod, ...other].map((r) => (
                  <tr key={r.source + r.record_id} className="border-b border-line/70 last:border-0">
                    <td className="py-2 pr-4">{r.source}</td>
                    <td className="py-2 pr-4 font-mono text-[12.5px]">{r.record_id}</td>
                    <td className="py-2 pr-4 text-ink/80">{r.issue}</td>
                    <td className="py-2">{r.in_period ? <span className="font-medium text-warn-strong">Yes</span> : <span className="text-muted">No</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {notes.length > 0 && (
        <details className="group mt-3 rounded-[4px] border border-warn/20 bg-white">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-[4px] px-4 text-sm font-medium text-ink transition-colors hover:bg-paper [&::-webkit-details-marker]:hidden">
            <span>How the numbers are calculated</span>
            <span className="flex items-center gap-1.5 text-xs font-normal text-muted">
              <span className="group-open:hidden">Show</span>
              <span className="hidden group-open:inline">Hide</span>
              <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" aria-hidden />
            </span>
          </summary>
          <ul className="list-disc space-y-1.5 px-4 pb-4 pl-8 text-[13px] text-muted">
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

// First sentence becomes the headline; the rest stays as the standfirst.
function splitSummary(s?: string | null): [string, string] {
  if (!s) return ["", ""];
  const m = s.match(/^(.+?[.!?])\s+([\s\S]*)$/);
  return m ? [m[1], m[2]] : [s, ""];
}
