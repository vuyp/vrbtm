/**
 * Seven days of a topic's volume, drawn small.
 *
 * Volume alone can't tell you whether a topic is arriving or leaving, and a
 * trending list that can't distinguish the two is only a popularity list. The
 * shape does the job a second number couldn't.
 */
export function Sparkline({
  values,
  width = 64,
  height = 22,
  className = "",
}: {
  values: number[];
  width?: number;
  height?: number;
  className?: string;
}) {
  if (values.length < 2) return null;

  const max = Math.max(...values, 1);
  const step = width / (values.length - 1);
  const y = (v: number) => height - 1.5 - (v / max) * (height - 3);

  const points = values.map((v, i) => `${(i * step).toFixed(1)},${y(v).toFixed(1)}`);
  const line = `M${points.join(" L")}`;
  // The fill closes the path along the baseline so the line reads as a volume.
  const area = `${line} L${width},${height} L0,${height} Z`;

  const last = values[values.length - 1];
  const rising = last >= (values[values.length - 2] ?? 0);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`shrink-0 overflow-visible ${className}`}
      role="img"
      aria-label={`Activity over the last ${values.length} days, ${
        rising ? "rising" : "falling"
      }`}
    >
      <path d={area} fill="var(--accent-soft)" />
      <path
        d={line}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.9}
      />
      <circle
        cx={width}
        cy={y(last)}
        r="2"
        fill="var(--accent)"
        stroke="var(--canvas)"
        strokeWidth="1.2"
      />
    </svg>
  );
}
