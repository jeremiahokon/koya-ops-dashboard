// Small presentational pieces shared by the report page. Server components only.
import { ArrowDown, ArrowUp, Minus } from "lucide-react";

export type Kind = "count" | "money" | "rate" | "days";

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export function fmt(v: unknown, kind: Kind, signed = false) {
  if (!isNum(v)) return "–";
  if (kind === "rate") return `${(v * 100).toFixed(1)}%`;
  if (kind === "days") return `${v.toLocaleString("en-US", { maximumFractionDigits: 1 })} days`;
  if (kind === "money") {
    // Small amounts (cost per lead, return per $1) keep their cents; totals round to whole dollars.
    const small = Math.abs(v) < 100 && !Number.isInteger(v);
    const s = Math.abs(v).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: small ? 2 : 0, maximumFractionDigits: small ? 2 : 0 });
    if (signed && v !== 0) return (v > 0 ? "+" : "−") + s;
    return v < 0 ? "−" + s : s;
  }
  return v.toLocaleString("en-US");
}

// "3 projects", "1 project": counts read as things, not bare numbers.
export function unitize(v: unknown, unit?: string) {
  if (!isNum(v) || !unit) return "";
  return v === 1 && unit.endsWith("s") ? unit.slice(0, -1) : unit;
}

// Change against the previous equal-length window, spelled out.
// The arrow always shows which way the number moved. The colour and the word after it say whether that move is
// good or bad for the business: fewer delays is a down arrow in green, more exits is an up arrow in red.
export function Delta({ cur, prev, kind, goodWhenDown = false, tone = "light", unit }: { cur: unknown; prev: unknown; kind: Kind; goodWhenDown?: boolean; tone?: "light" | "dark"; unit?: string }) {
  if (!isNum(cur) || !isNum(prev)) return null;
  const diff = cur - prev;
  if (Math.abs(diff) < 1e-9) {
    return (
      <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium ${tone === "dark" ? "bg-white/10 text-white/75" : "bg-paper text-muted"}`}>
        <Minus className="size-3" strokeWidth={2.5} /> Same as previous period
      </span>
    );
  }
  const up = diff > 0;
  const good = goodWhenDown ? !up : up;
  const a = Math.abs(diff);
  let amount: string;
  if (kind === "rate") amount = `${(a * 100).toFixed(1)} pts ${up ? "higher" : "lower"}`;
  else if (kind === "days") amount = `${fmt(a, "days")} ${up ? "longer" : "shorter"}`;
  else if (kind === "money") amount = `${fmt(a, "money")} ${up ? "more" : "less"}`;
  else amount = `${fmt(a, "count")} ${up ? "more" : "fewer"}`;
  const pct = kind !== "rate" && prev !== 0 ? ` (${up ? "+" : "−"}${Math.abs((diff / prev) * 100).toFixed(0)}%)` : "";
  const Icon = up ? ArrowUp : ArrowDown;
  const cls =
    tone === "dark"
      ? good ? "bg-mint/15 text-mint" : "bg-[#ff9b85]/15 text-[#ffb3a3]"
      : good ? "bg-good-surface text-good-strong" : "bg-bad-surface text-bad-strong";
  return (
    <span className={`num inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold ${cls}`}>
      <Icon className="size-3.5" strokeWidth={2.5} aria-hidden />
      {amount}
      {pct}
      <span className="font-normal opacity-80">· {good ? "better" : "worse"}</span>
      <span className="sr-only">{unit ? ` ${unit}` : ""} than the previous period</span>
    </span>
  );
}

// One KPI card: what it is, the number with its unit, what the number counts, and how it compares.
export function Kpi(p: {
  label: string;
  value: unknown;
  kind: Kind;
  unit?: string;
  note?: React.ReactNode;
  prev?: unknown;
  goodWhenDown?: boolean;
  signed?: boolean;
  noCompare?: string;
}) {
  const hasPrev = p.prev !== undefined && isNum(p.prev);
  return (
    <div className="flex flex-col rounded-sm border border-line bg-white px-4 py-3.5">
      <p className="text-[13px] font-medium text-ink/75">{p.label}</p>
      <p className="mt-1.5 flex items-baseline gap-1.5">
        <span className="num text-[26px] font-semibold leading-none tracking-tight text-ink">{fmt(p.value, p.kind, p.signed)}</span>
        {p.unit && <span className="text-sm text-muted">{unitize(p.value, p.unit)}</span>}
      </p>
      {p.note && <p className="mt-2 text-[13px] leading-snug text-muted">{p.note}</p>}
      <div className="min-h-3 flex-1" />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line/70 pt-2.5 text-xs text-muted">
        {hasPrev ? (
          <>
            <Delta cur={p.value} prev={p.prev} kind={p.kind} goodWhenDown={p.goodWhenDown} unit={p.unit} />
            <span>
              vs {fmt(p.prev, p.kind)}
              {p.unit ? ` ${unitize(p.prev, p.unit)}` : ""} last period
            </span>
          </>
        ) : (
          <span>{p.noCompare ?? "No previous-period figure to compare"}</span>
        )}
      </div>
    </div>
  );
}

// Horizontal bars: magnitude in one hue, the row that matters most picked out in the accent.
export function Bars({ title, caption, rows, kind, emphasis = "max", tone = "forest", unit }: {
  title: string;
  caption?: string;
  rows: { label: string; value: number; note?: string }[];
  kind: Kind;
  emphasis?: "max" | "none";
  tone?: "forest" | "bad";
  unit?: string;
}) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  const top = emphasis === "max" && max > 0 ? rows.findIndex((r) => r.value === max) : -1;
  return (
    <figure className="rounded-sm border border-line bg-white p-4">
      <figcaption className="mb-3.5">
        <span className="block text-[13px] font-medium text-ink">{title}</span>
        {caption && <span className="mt-0.5 block text-xs text-muted">{caption}</span>}
      </figcaption>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No records in this period.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r, i) => {
            const w = max > 0 ? Math.max(2, (r.value / max) * 100) : 0;
            const hot = i === top;
            const fill = hot ? (tone === "bad" ? "bg-bad" : "bg-forest-900") : tone === "bad" ? "bg-bad/35" : "bg-sage/55";
            return (
              <li key={r.label} className="grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] items-center gap-3 text-[13px]">
                <span className="min-w-0">
                  <span className={`block truncate ${hot ? "font-semibold text-ink" : "text-ink/80"}`} title={r.label}>{r.label}</span>
                  {r.note && <span className="block text-xs leading-snug text-muted">{r.note}</span>}
                </span>
                <span className="h-2.5 rounded-sm bg-paper" title={`${r.label}: ${fmt(r.value, kind)}${unit ? ` ${unitize(r.value, unit)}` : ""}${r.note ? ` · ${r.note}` : ""}`}>
                  <span className={`bar-fill block h-full rounded-sm ${fill}`} style={{ width: `${w}%`, animationDelay: `${i * 60}ms` }} />
                </span>
                <span className={`num whitespace-nowrap text-right ${hot ? "font-semibold text-ink" : "text-ink/80"}`}>
                  {fmt(r.value, kind)}
                  {unit ? ` ${unitize(r.value, unit)}` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </figure>
  );
}

export function SeverityPill({ level }: { level: "high" | "medium" | "low" }) {
  const cls = level === "high" ? "bg-bad-surface text-bad-strong" : level === "medium" ? "bg-warn-surface text-warn-strong" : "bg-paper text-muted";
  const dot = level === "high" ? "bg-bad" : level === "medium" ? "bg-warn" : "bg-sage";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-semibold ${cls}`}>
      <span className={`size-1.5 rounded-full ${dot}`} /> {level[0].toUpperCase() + level.slice(1)}
    </span>
  );
}

export function fmtDate(d: string | null | undefined, withYear = true) {
  if (!d) return "–";
  return new Date(d.slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" });
}
export function fmtDateTime(d: string) {
  return new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }) + " WAT";
}
