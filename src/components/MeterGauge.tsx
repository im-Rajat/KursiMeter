"use client";

import React from "react";

interface MeterGaugeProps {
  score: number | null;
  size?: "sm" | "md" | "lg";
  label?: string;
}

function getArcColor(score: number | null): string {
  if (score === null) return "#a8a29e";
  if (score >= 4.0) return "#15803d"; // deep forest green
  if (score >= 3.0) return "#0f766e"; // civic teal
  if (score >= 2.0) return "#ea580c"; // warm saffron/orange
  return "#dc2626"; // urgent red
}

function getWordLabel(score: number | null): string {
  if (score === null) return "Unrated";
  if (score >= 4.0) return "Strong";
  if (score >= 3.0) return "Steady";
  if (score >= 2.0) return "Mixed";
  if (score >= 1.0) return "Weak";
  return "Critical";
}

/**
 * Signature KursiMeter semicircular 0.0–5.0 dial gauge.
 * Visually communicates the brand in under 1 second.
 */
export function MeterGauge({ score, size = "md", label }: MeterGaugeProps) {
  const ratio = score !== null ? Math.min(1, Math.max(0, score / 5)) : 0;
  const color = getArcColor(score);
  const verdict = label ?? getWordLabel(score);

  const dims =
    size === "sm"
      ? { w: 96, h: 58, r: 36, stroke: 7, numClass: "text-xl", subClass: "text-[9px]" }
      : size === "lg"
        ? { w: 184, h: 108, r: 70, stroke: 12, numClass: "text-4xl", subClass: "text-[11px]" }
        : { w: 124, h: 74, r: 48, stroke: 9, numClass: "text-2xl", subClass: "text-[10px]" };

  const cx = dims.w / 2;
  const cy = dims.h - 8;
  const circumference = Math.PI * dims.r;
  const dashOffset = circumference * (1 - ratio);

  // Needle position along top semicircle (180deg = 0, 0deg = 5)
  const angle = Math.PI * (1 - ratio);
  const needleLen = dims.r - dims.stroke - 2;
  const nx = cx + needleLen * Math.cos(angle);
  const ny = cy - needleLen * Math.sin(angle);

  const arcPath = `M ${cx - dims.r} ${cy} A ${dims.r} ${dims.r} 0 0 1 ${cx + dims.r} ${cy}`;

  return (
    <div className="inline-flex flex-col items-center select-none">
      <svg
        width={dims.w}
        height={dims.h}
        viewBox={`0 0 ${dims.w} ${dims.h}`}
        aria-label={`Meter score ${score !== null ? score.toFixed(1) : "unrated"} out of 5`}
      >
        {/* Background track */}
        <path
          d={arcPath}
          fill="none"
          stroke="currentColor"
          strokeWidth={dims.stroke}
          strokeLinecap="round"
          className="text-stone-200 dark:text-stone-700"
        />
        {/* Filled active arc */}
        {score !== null && (
          <path
            d={arcPath}
            fill="none"
            stroke={color}
            strokeWidth={dims.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        )}
        {/* Needle */}
        {score !== null && (
          <>
            <line
              x1={cx}
              y1={cy}
              x2={nx}
              y2={ny}
              stroke="currentColor"
              strokeWidth={size === "lg" ? 3 : 2}
              strokeLinecap="round"
              className="text-[#171614] dark:text-[#f5f3ee]"
            />
            <circle
              cx={cx}
              cy={cy}
              r={size === "lg" ? 5 : 3.5}
              fill="currentColor"
              className="text-[#171614] dark:text-[#f5f3ee]"
            />
          </>
        )}
      </svg>

      <div className="-mt-1 text-center leading-none">
        <div
          className={`${dims.numClass} font-extrabold tabular-nums tracking-tight`}
          style={{ color: score !== null ? color : undefined }}
        >
          {score !== null ? score.toFixed(1) : "--"}
          <span className="ml-0.5 text-[11px] font-semibold text-stone-400">/5</span>
        </div>
        <div
          className={`${dims.subClass} mt-1 font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400`}
        >
          {verdict}
        </div>
      </div>
    </div>
  );
}
