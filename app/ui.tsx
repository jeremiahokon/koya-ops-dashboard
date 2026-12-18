// Small presentational pieces shared by the report page. Server components only.
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

export type Kind = "count" | "money" | "rate" | "days";

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export function fmt(v: unknown, kind: Kind, signed = false) {
  if (!isNum(v)) return "–";
  if (kind === "rate") return `${(v * 100).toFixed(1)}%`;
  if (kind === "days") return `${v.toLocaleString("en-US", { maximumFractionDigits: 1 })} days`;
  if (kind === "money") {
    const s = Math.abs(v).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
    if (signed && v !== 0) return (v > 0 ? "+" : "−") + s;
    return v < 0 ? "−" + s : s;
  }
  return v.toLocaleString("en-US");
}

// Change against the previous equal-length window. Rates move in percentage points, everything else in %.
export function Delta({ cur, prev, kind, goodWhenDown = false, tone = "light" }: { cur: unknown; prev: unknown; kind: Kind; goodWhenDown?: boolean; tone?: "light" | "dark" }) {
  if (!isNum(cur) || !isNum(prev)) return null;
  const diff = cur - prev;
  let text: string;
  if (kind === "rate") text = `${Math.abs(diff * 100).toFixed(1)} pts`;
  else if (prev === 0) text = diff === 0 ? "0%" : "new";
  else text = `${Math.abs((diff / prev) * 100).toFixed(1)}%`;

  if (Math.abs(diff) < 1e-9) {
    return (
      <span className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-xs font-medium ${tone === "dark" ? "bg-white/10 text-white/70" : "bg-paper text-muted"}`}>
        <Minus className="size-3" strokeWidth={2.5} /> no change
      </span>
    );
  }
  const up = diff > 0;
  const good = goodWhenDown ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const cls =
    tone === "dark"
      ? good ? "bg-mint/15 text-mint" : "bg-[#ff9b85]/15 text-[#ffb3a3]"
      : good ? "bg-good-surface text-good-strong" : "bg-bad-surface text-bad-strong";
  return (
    <span className={`num inline-flex items-center gap-0.5 rounded-[4px] px-2 py-0.5 text-xs font-semibold ${cls}`} title={`Previous period: ${fmt(prev, kind)}`}>
      <Icon className="size-3.5" strokeWidth={2.5} />
      {text}
      <span className="sr-only">{up ? "up" : "down"} vs previous period, {good ? "better" : "worse"}</span>
    </span>
  );
}

export function Kpi(p: { label: string; value: unknown; kind: Kind; prev?: unknown; goodWhenDown?: boolean; hint?: string; signed?: boolean }) {
  return (
    <div className="flex min-h-[112px] flex-col justify-between rounded-[4px] border border-line bg-white px-4 py-3.5">
      <p className="text-[13px] text-muted">{p.label}</p>
      <p className="num mt-1 text-[26px] font-semibold leading-none tracking-tight text-ink">{fmt(p.value, p.kind, p.signed)}</p>
      <div className="mt-2.5 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        {p.prev !== undefined && <Delta cur={p.value} prev={p.prev} kind={p.kind} goodWhenDown={p.goodWhenDown} />}
        {p.hint && <span>{p.hint}</span>}
      </div>
    </div>
  );
}

// Horizontal bars: magnitude in one hue, the row that matters most picked out in the accent.
export function Bars({ title, rows, kind, emphasis = "max", tone = "forest", unit }: {
  title: string;
  rows: { label: string; value: number; note?: string }[];
  kind: Kind;
  emphasis?: "max" | "none";
  tone?: "forest" | "bad";
  unit?: string;
}) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  const top = emphasis === "max" && max > 0 ? rows.findIndex((r) => r.value === max) : -1;
  return (
    <figure className="rounded-[4px] border border-line bg-white p-4">
      <figcaption className="mb-3 text-[13px] font-medium text-ink">{title}</figcaption>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No records in this period.</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r, i) => {
            const w = max > 0 ? Math.max(2, (r.value / max) * 100) : 0;
            const hot = i === top;
            const fill = hot ? (tone === "bad" ? "bg-bad" : "bg-forest-900") : tone === "bad" ? "bg-bad/35" : "bg-sage/55";
            return (
              <li key={r.label} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_auto] items-center gap-3 text-[13px]">
                <span className={`truncate ${hot ? "font-semibold text-ink" : "text-muted"}`} title={r.label}>{r.label}</span>
                <span className="h-2.5 rounded-[4px] bg-paper" title={`${r.label}: ${fmt(r.value, kind)}${unit ? ` ${unit}` : ""}${r.note ? ` · ${r.note}` : ""}`}>
                  <span className={`bar-fill block h-full rounded-[4px] ${fill}`} style={{ width: `${w}%`, animationDelay: `${i * 60}ms` }} />
                </span>
                <span className={`num text-right ${hot ? "font-semibold text-ink" : "text-ink/80"}`}>
                  {fmt(r.value, kind)}
                  {r.note && <span className="ml-1.5 font-normal text-muted">{r.note}</span>}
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
    <span className={`inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-xs font-semibold ${cls}`}>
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
