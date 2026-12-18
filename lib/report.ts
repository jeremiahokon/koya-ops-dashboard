// Server-only helpers: imported by the page and the server action, never by a client component.
import { createClient } from "@supabase/supabase-js";

export const REF_DATE = "2026-06-30";
export const PERIODS = [
  { key: "last_30", label: "Last 30 days" },
  { key: "last_90", label: "Last 90 days" },
  { key: "ytd", label: "Year to date" },
  { key: "custom", label: "Custom range" },
] as const;
export type PeriodKey = (typeof PERIODS)[number]["key"];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export type Selection = { period: PeriodKey; start: string; end: string; key: string; valid: boolean };

export function readSelection(sp: Record<string, string | string[] | undefined>): Selection {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const raw = one(sp.period);
  const period = (PERIODS.some((p) => p.key === raw) ? raw : "ytd") as PeriodKey;
  const start = one(sp.start);
  const end = one(sp.end);
  if (period !== "custom") return { period, start: "", end: "", key: period, valid: true };
  const valid = ISO.test(start) && ISO.test(end) && start <= end;
  return { period, start, end, key: valid ? `custom_${start}_${end}` : "", valid };
}

export type Report = {
  period_key: string;
  period_label: string | null;
  period_start: string | null;
  period_end: string | null;
  previous_start: string | null;
  previous_end: string | null;
  metrics: Record<string, unknown> | null;
  insights: Insights | null;
  dq_warnings: { period_warnings?: string[]; records?: DqRecord[]; method_notes?: string[] } | null;
  model: string | null;
  ai_status: string | null;
  generated_at: string | null;
  last_run_status: string | null;
  last_run_at: string | null;
  last_error: string | null;
};
export type DqRecord = { source: string; record_id: string; issue: string; in_period: boolean };
export type Insights = {
  executive_summary: string;
  risks: { department: string; severity: "high" | "medium" | "low"; title: string; evidence: string }[];
  recommended_actions: { owner: string; action: string; why: string }[];
  department_insights: { sales: string; delivery: string; people: string };
  data_quality_warnings: string[];
  confidence: "high" | "medium" | "low";
};

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function getReport(periodKey: string): Promise<Report | null> {
  const { data, error } = await supabase().from("reports").select("*").eq("period_key", periodKey).maybeSingle();
  if (error) throw new Error(`Could not read the report from Supabase: ${error.message}`);
  return data as Report | null;
}
