import Link from "next/link";

import Gauge from "@/components/Gauge";
import { since } from "@/lib/date";
import type { Reading } from "@/lib/db";
import { describe, KIND_LABEL, type Level, type Targets } from "@/lib/ranges";

const ICON: Record<"bp" | "sugar" | "spo2", string> = {
  bp: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z",
  sugar: "M12 2.7s6 6.2 6 10.8a6 6 0 0 1-12 0C6 8.9 12 2.7 12 2.7Z",
  spo2: "M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2M17.7 7.7A2.5 2.5 0 1 1 19.5 12H2",
};

const STATUS_TEXT: Record<Level, string> = {
  ok: "text-emerald-600 dark:text-emerald-400",
  watch: "text-amber-600 dark:text-amber-400",
  alert: "text-rose-600 dark:text-rose-400",
};

function Label({ kind }: { kind: "bp" | "sugar" | "spo2" }) {
  return (
    <p className="flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}
           strokeLinecap="round" strokeLinejoin="round">
        <path d={ICON[kind]} />
      </svg>
      {KIND_LABEL[kind]}
    </p>
  );
}

export default function VitalCard({
  kind,
  reading,
  targets,
  wide = false,
}: {
  kind: "bp" | "sugar" | "spo2";
  reading: Reading | undefined;
  targets: Targets;
  wide?: boolean;
}) {
  const span = wide ? "col-span-2" : "";

  if (!reading) {
    return (
      <Link href="/log" className={`card press flex flex-col justify-between gap-3 p-4 ${span}`}>
        <Label kind={kind} />
        <p className="text-sm text-slate-400">Not recorded yet. Tap to add.</p>
      </Link>
    );
  }

  const d = describe(reading, targets);
  const v = reading.v1 ?? 0;
  const gauge =
    kind === "bp"
      ? { min: 80, max: 200, zoneLow: targets.bp_sys_low, zoneHigh: targets.bp_sys_high }
      : kind === "sugar"
        ? {
            min: 40,
            max: 300,
            zoneLow: reading.tag === "fasting" ? targets.sugar_fasting_low : targets.sugar_post_low,
            zoneHigh: reading.tag === "fasting" ? targets.sugar_fasting_high : targets.sugar_post_high,
          }
        : { min: 85, max: 100, zoneLow: targets.spo2_low, zoneHigh: 100 };

  const status = d.note ? d.note.charAt(0).toUpperCase() + d.note.slice(1) : "";

  const figures = (
    <div>
      <Label kind={kind} />
      <p className="mt-3 text-4xl font-semibold tracking-tight tnum">{d.value}</p>
      <p className="mt-0.5 text-sm text-slate-400">{d.unit}</p>
      <p className={`mt-1 text-sm font-semibold ${STATUS_TEXT[d.level]}`}>{status}</p>
    </div>
  );

  return (
    <Link
      href={`/history?kind=${kind}`}
      className={`card press flex p-4 ${span} ${wide ? "items-center justify-between gap-3" : "flex-col"}`}
    >
      {wide ? (
        <>
          {figures}
          <div className="flex w-40 shrink-0 flex-col items-center">
            <Gauge {...gauge} value={v} level={d.level} className="w-full" />
            <p className="-mt-1 text-xs text-slate-400">{since(reading.taken_at)}</p>
          </div>
        </>
      ) : (
        <>
          <Label kind={kind} />
          <Gauge {...gauge} value={v} level={d.level} className="mx-auto mt-2 w-full max-w-[9rem]" />
          <p className="-mt-3 text-3xl font-semibold tracking-tight tnum">{d.value}</p>
          <p className="text-sm text-slate-400">{d.unit}</p>
          <p className="mt-1 flex items-center justify-between text-sm">
            <span className={`font-semibold ${STATUS_TEXT[d.level]}`}>{status}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">{since(reading.taken_at)}</p>
        </>
      )}
    </Link>
  );
}
