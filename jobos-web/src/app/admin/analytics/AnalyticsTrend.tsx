"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { AdminSnapshot } from "@/types/adminAnalytics";

const format = (value: string, hourly: boolean) => new Date(value).toLocaleString("en-IN", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short",
  ...(hourly ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
});
export default function AnalyticsTrend({ data }: { data: AdminSnapshot }) {
  const svg = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(560);
  const [selected, setSelected] = useState<number | null>(null);
  useEffect(() => {
    if (!svg.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(entries => {
      const next = entries[0]?.contentRect.width;
      if (next) setWidth(Math.max(220, Math.floor(next)));
    });
    observer.observe(svg.current);
    return () => observer.disconnect();
  }, []);
  const hourly = data.days === 1;
  const max = Math.max(1, ...data.trend.flatMap(row => [row.signups, row.active]));
  const x = (i: number) => 42 + i * (width - 78) / Math.max(1, data.trend.length - 1);
  const y = (n: number) => 154 - n * 125 / max;
  const index = Math.min(selected ?? data.trend.length - 1, data.trend.length - 1);
  const row = data.trend[index];
  const points = (key: "signups" | "active") => data.trend.map((r, i) => `${x(i)},${y(r[key])}`).join(" ");
  const ticks = [...new Set([0, Math.floor((data.trend.length - 1) / 2), data.trend.length - 1])];
  const selectAt = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "touch" && event.type === "pointermove") return;
    const transform = event.currentTarget.getScreenCTM();
    if (!transform) return;
    const point = event.currentTarget.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const localX = point.matrixTransform(transform.inverse()).x;
    setSelected(Math.max(0, Math.min(data.trend.length - 1, Math.round((localX - 42) / (width - 78) * (data.trend.length - 1)))));
  };
  if (!row) return <p>No recorded activity in this period.</p>;
  const label = `${format(row.day, hourly)}${hourly && row.until ? ` – ${format(row.until, true)}` : ""} · IST`;
  return <>
    <div className="aa-legend"><span><i />New accounts</span><span><i />Active accounts</span></div>
    <svg ref={svg} className="aa-trend" viewBox={`0 0 ${width} 190`} role="img"
      aria-label={`${hourly ? "Hourly" : "Daily"} account activity. ${label}: ${row.signups} new accounts, ${row.active} active accounts.`}
      onPointerMove={selectAt} onPointerDown={selectAt}>
      <title>{hourly ? "Hourly" : "Daily"} account activity · IST</title>
      {(max < 2 ? [0, 1] : [0, .5, 1]).map(t => <g key={t}>
        <line x1="40" x2={width - 26} y1={y(max * t)} y2={y(max * t)} />
        <text x="30" y={y(max * t) + 4} textAnchor="end">{Math.round(max * t)}</text>
      </g>)}
      <polyline className="aa-series-active" points={points("active")} fill="none" />
      <polyline className="aa-series-new" points={points("signups")} fill="none" />
      <line className="aa-trend-guide" x1={x(index)} x2={x(index)} y1="25" y2="154" />
      <circle className="aa-trend-active-dot" cx={x(index)} cy={y(row.active)} r="4" />
      <circle className="aa-trend-new-dot" cx={x(index)} cy={y(row.signups)} r="4" />
      {ticks.map(i => <text key={i} x={x(i)} y="179" textAnchor="middle">{
        hourly ? new Date(data.trend[i].day).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }) : format(data.trend[i].day, false)
      }</text>)}
    </svg>
    <div className="aa-trend-detail" aria-live="polite" aria-atomic="true">
      <strong>{label}</strong>
      <span>New accounts: <b>{row.signups}</b> · Active accounts: <b>{row.active}</b></span>
    </div>
    <label className="aa-trend-control">Hover or tap the chart, or select a time
      <input type="range" min="0" max={data.trend.length - 1} value={index}
        aria-label="Account activity time" aria-valuetext={label}
        onChange={event => setSelected(Number(event.target.value))} />
    </label>
    <p className="aa-caption">Active accounts are distinct within each time interval; adding intervals can count the same account more than once.</p>
  </>;
}
