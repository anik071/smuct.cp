import { fmtDate } from '@/lib/format';

type Point = { at: string; rating: number; contest: string };

/** Codeforces rating over time, drawn on the rank bands. */
export function RatingChart({ points }: { points: Point[] }) {
  if (points.length < 2) return null;
  const W = 720, H = 240, P = { l: 44, r: 12, t: 12, b: 26 };
  const xs = points.map((p) => new Date(p.at).getTime());
  const ys = points.map((p) => p.rating);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const lo = Math.max(0, Math.floor((Math.min(...ys) - 100) / 100) * 100);
  const hi = Math.ceil((Math.max(...ys) + 100) / 100) * 100;
  const x = (t: number) => P.l + ((t - minX) / (maxX - minX || 1)) * (W - P.l - P.r);
  const y = (r: number) => P.t + (1 - (r - lo) / (hi - lo || 1)) * (H - P.t - P.b);
  const bands: [number, number, string][] = [
    [0, 1200, 'var(--cf-newbie)'], [1200, 1400, 'var(--cf-pupil)'], [1400, 1600, 'var(--cf-specialist)'],
    [1600, 1900, 'var(--cf-expert)'], [1900, 2100, 'var(--cf-cm)'], [2100, 2400, 'var(--cf-master)'], [2400, 4000, 'var(--cf-gm)'],
  ];
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(xs[i]).toFixed(1)},${y(p.rating).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  const best = Math.max(...ys);
  const ticks = Array.from({ length: 5 }, (_, i) => Math.round(lo + ((hi - lo) * i) / 4));

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Codeforces rating across ${points.length} rated contests, from ${points[0].rating} to ${last.rating}, best ${best}.`}>
        {bands.map(([a, b, c]) => {
          if (b <= lo || a >= hi) return null;
          const top = y(Math.min(b, hi)), bottom = y(Math.max(a, lo));
          return <rect key={a} x={P.l} y={top} width={W - P.l - P.r} height={bottom - top} fill={c} opacity={0.1} />;
        })}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--line)" />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)" fontFamily="var(--font-mono)">{t}</text>
          </g>
        ))}
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle key={i} cx={x(xs[i])} cy={y(p.rating)} r={3} fill="var(--surface)" stroke="var(--primary)" strokeWidth={1.5}>
            <title>{`${p.contest}: ${p.rating}`}</title>
          </circle>
        ))}
        <text x={P.l} y={H - 6} fontSize="11" fill="var(--muted)">{fmtDate(points[0].at, { month: 'short', year: 'numeric' })}</text>
        <text x={W - P.r} y={H - 6} fontSize="11" fill="var(--muted)" textAnchor="end">{fmtDate(last.at, { month: 'short', year: 'numeric' })}</text>
      </svg>
    </figure>
  );
}
