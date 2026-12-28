"use client";
/** Glisor cu partea aleasă colorată; `--p` e poziția, în procente. */
export default function Range({ label, val, value, onChange, min, max, step }: { label: string; val: string; value: number; onChange: (n: number) => void; min: number; max: number; step: number }) {
  const p = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return <label className="range" style={{ "--p": `${p}%` } as React.CSSProperties}><span className="num">{label}<strong>{val}</strong></span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={val} onChange={(e) => onChange(+e.target.value)} /></label>;
}
