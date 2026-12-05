import type { Level } from "@/lib/ranges";

const STROKE: Record<Level, string> = {
  ok: "stroke-emerald-500",
  watch: "stroke-amber-500",
  alert: "stroke-rose-500",
};
const FILL: Record<Level, string> = {
  ok: "fill-emerald-500",
  watch: "fill-amber-500",
  alert: "fill-rose-500",
};

const ARC = "M 12 60 A 48 48 0 0 1 108 60";

/**
 * Half-circle gauge. The faint band is the target zone, the coloured arc runs
 * up to the reading, and the dot sweeps there on load.
 */
export default function Gauge({
  value,
  min,
  max,
  zoneLow,
  zoneHigh,
  level,
  className = "",
}: {
  value: number;
  min: number;
  max: number;
  zoneLow: number;
  zoneHigh: number;
  level: Level;
  className?: string;
}) {
  const pct = (v: number) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100));
  const at = pct(value);
  const zStart = pct(zoneLow);
  const zLen = Math.max(0, pct(zoneHigh) - zStart);

  return (
    <svg viewBox="0 0 120 70" className={className} aria-hidden>
      <path d={ARC} pathLength={100} fill="none" strokeWidth={9} strokeLinecap="round"
            className="stroke-slate-200/80 dark:stroke-slate-800" />
      <path d={ARC} pathLength={100} fill="none" strokeWidth={9}
            strokeDasharray={`${zLen} ${100 - zLen}`} strokeDashoffset={-zStart}
            className="stroke-emerald-300/40 dark:stroke-emerald-500/20" />
      <path d={ARC} pathLength={100} fill="none" strokeWidth={9} strokeLinecap="round"
            strokeDasharray={`${Math.max(at, 0.01)} 100`}
            className={`arc-grow ${STROKE[level]}`} />
      <g className="dot-sweep" style={{ transformOrigin: "60px 60px", transform: `rotate(${at * 1.8}deg)` }}>
        <circle cx={12} cy={60} r={7} className="fill-white dark:fill-slate-900" />
        <circle cx={12} cy={60} r={4.2} className={`dot-pop ${FILL[level]}`} />
      </g>
    </svg>
  );
}
