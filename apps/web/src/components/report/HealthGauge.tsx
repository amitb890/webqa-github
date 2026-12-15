'use client';
// Health score dial (design: Design/version-1/website/analysis/health-score.png). A 240-degree dial: angles are
// measured from straight up, -120 (score 0) to +120 (score 100). The needle sweeps from 0 to the score when the
// dial is first seen, and the number counts up with it; the number and the hub take the colour of the band.
import { useRef } from 'react';
import { useAnimateOnce } from './useAnimateOnce';

const CX = 150, CY = 142, R = 92, BAND_W = 58, SWEEP = 240;
/** Four equal bands, as in version 1. `from` is the lowest score of the band. */
export const BANDS = [
  { label: 'POOR', name: 'Poor', from: 0, to: 25, color: '#b23434' },
  { label: 'AVG', name: 'Average', from: 25, to: 50, color: '#cc6233' },
  { label: 'GOOD', name: 'Good', from: 50, to: 75, color: '#e9963e' },
  { label: 'BEST', name: 'Best', from: 75, to: 100, color: '#57b279' },
];
const angleOf = (value: number) => -SWEEP / 2 + (value / 100) * SWEEP;
const at = (deg: number, r = R) => [CX + r * Math.sin((deg * Math.PI) / 180), CY - r * Math.cos((deg * Math.PI) / 180)];
const arc = (from: number, to: number) => {
  const [x1, y1] = at(from), [x2, y2] = at(to);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
};
export const bandOf = (score: number) => [...BANDS].reverse().find((b) => score >= b.from) ?? BANDS[0];

export default function HealthGauge({ score }: { score: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const p = useAnimateOnce(ref, 1800);
  const value = p * score;
  const colour = bandOf(value).color;
  return (
    <svg ref={ref} className="rp-gauge" viewBox="0 0 300 232" role="img" aria-label={`Health score ${score} out of 100: ${bandOf(score).name}`}>
      {BANDS.map((b) => <path key={b.label} d={arc(angleOf(b.from), angleOf(b.to))} fill="none" stroke={b.color} strokeWidth={BAND_W} />)}
      {BANDS.map((b) => {
        const deg = angleOf((b.from + b.to) / 2), [x, y] = at(deg);
        return <text key={b.label} className="rp-gauge-label" x={x.toFixed(1)} y={y.toFixed(1)} textAnchor="middle" dominantBaseline="central" transform={`rotate(${deg.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`}>{b.label}</text>;
      })}
      <circle cx={CX} cy={CY} r="27" fill={colour} />
      <g className="rp-gauge-needle" style={{ transformOrigin: `${CX}px ${CY}px`, transform: `rotate(${angleOf(value)}deg)` }}>
        <path d={`M${CX} ${CY - R - BAND_W / 2 + 6}L${CX + 9} ${CY - 2}A9.5 9.5 0 0 1 ${CX - 9} ${CY - 2}z`} fill="#111" />
        <circle cx={CX} cy={CY} r="4.5" fill="#fff" />
      </g>
      <text className="rp-gauge-score" x={CX} y={CY + 82} textAnchor="middle" fill={colour}>{Math.round(value)}</text>
    </svg>
  );
}
