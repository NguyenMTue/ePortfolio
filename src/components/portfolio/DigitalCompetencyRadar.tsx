import type { DigitalDomainSummary } from "@/lib/portfolio-data";

interface DigitalCompetencyRadarProps {
  domains: DigitalDomainSummary[];
  variant?: "dark" | "light";
}

const RADAR_THEMES = {
  dark: {
    container: "rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4",
    title: "text-sm font-bold text-slate-100",
    badge:
      "rounded-full border border-teal-400/25 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300",
    gridStroke: "#334155",
    tickFill: "#94a3b8",
    polygonFill: "rgba(45, 212, 191, 0.2)",
    polygonStroke: "#5eead4",
    dotFill: "#5eead4",
    dotStroke: "#0f172a",
    labelFill: "#e2e8f0",
    scoreFill: "#5eead4",
  },
  light: {
    container: "rounded-xl border border-slate-200 bg-slate-50/70 p-4",
    title: "text-sm font-bold text-slate-900",
    badge:
      "rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800",
    gridStroke: "#cbd5e1",
    tickFill: "#475569",
    polygonFill: "rgba(29, 78, 216, 0.18)",
    polygonStroke: "#1d4ed8",
    dotFill: "#1d4ed8",
    dotStroke: "#ffffff",
    labelFill: "#0f172a",
    scoreFill: "#1d4ed8",
  },
} as const;

const CENTER_X = 240;
const CENTER_Y = 175;
const MAX_RADIUS = 100;
const RING_LEVELS = [25, 50, 75, 100];

const LABEL_LAYOUT: Array<{
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}> = [
  { x: 240, y: 36, anchor: "middle" },
  { x: 344, y: 112, anchor: "start" },
  { x: 344, y: 228, anchor: "start" },
  { x: 240, y: 306, anchor: "middle" },
  { x: 136, y: 228, anchor: "end" },
  { x: 136, y: 112, anchor: "end" },
];

function getVertexPoint(index: number, ratio: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * Math.PI) / 3;
  const radius = MAX_RADIUS * ratio;
  return {
    x: Number((CENTER_X + radius * Math.cos(angle)).toFixed(2)),
    y: Number((CENTER_Y + radius * Math.sin(angle)).toFixed(2)),
  };
}

export function DigitalCompetencyRadar({
  domains,
  variant = "dark",
}: DigitalCompetencyRadarProps) {
  const theme = RADAR_THEMES[variant];
  const safeDomains = domains.slice(0, 6);
  const ariaSummary = safeDomains
    .map((d) => `${d.shortLabel}: ${d.averageProficiency}%`)
    .join(", ");

  const dataPoints = safeDomains.map((d, idx) =>
    getVertexPoint(idx, Math.max(0, Math.min(100, d.averageProficiency)) / 100),
  );
  const polygonPoints = dataPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className={theme.container}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className={theme.title}>Biểu đồ Radar 6 miền năng lực số</h3>
        <span className={theme.badge}>TT 02/2025/TT-BGDĐT</span>
      </div>

      <svg
        viewBox="0 0 480 350"
        role="img"
        aria-label={`Biểu đồ 6 miền năng lực số: ${ariaSummary}`}
        className="mx-auto h-auto w-full max-w-[480px]"
      >
        <title>{`Biểu đồ 6 miền năng lực số (${ariaSummary})`}</title>

        {/* Concentric grid rings */}
        {RING_LEVELS.map((level) => {
          const pts = Array.from({ length: 6 }, (_, idx) => {
            const p = getVertexPoint(idx, level / 100);
            return `${p.x},${p.y}`;
          }).join(" ");
          return (
            <polygon
              key={level}
              points={pts}
              fill="none"
              stroke={theme.gridStroke}
              strokeWidth={1}
              strokeDasharray={level === 100 ? undefined : "3 3"}
            />
          );
        })}

        {/* Radial axes */}
        {Array.from({ length: 6 }, (_, idx) => {
          const outer = getVertexPoint(idx, 1);
          return (
            <line
              key={idx}
              x1={CENTER_X}
              y1={CENTER_Y}
              x2={outer.x}
              y2={outer.y}
              stroke={theme.gridStroke}
              strokeWidth={1}
            />
          );
        })}

        {/* Ring scale ticks */}
        {RING_LEVELS.map((level) => (
          <text
            key={level}
            x={CENTER_X + 4}
            y={CENTER_Y - (MAX_RADIUS * level) / 100 + 3}
            fontSize={9}
            fill={theme.tickFill}
          >
            {level}%
          </text>
        ))}

        {/* Filled competency polygon */}
        {dataPoints.length === 6 && (
          <polygon
            points={polygonPoints}
            fill={theme.polygonFill}
            stroke={theme.polygonStroke}
            strokeWidth={2.5}
          />
        )}

        {/* Vertex dots */}
        {dataPoints.map((pt, idx) => (
          <circle
            key={safeDomains[idx]?.domain ?? idx}
            cx={pt.x}
            cy={pt.y}
            r={4}
            fill={theme.dotFill}
            stroke={theme.dotStroke}
            strokeWidth={1.5}
          />
        ))}

        {/* Domain labels & scores */}
        {safeDomains.map((d, idx) => {
          const pos = LABEL_LAYOUT[idx];
          if (!pos) {
            return null;
          }
          return (
            <text
              key={d.domain}
              x={pos.x}
              y={pos.y}
              textAnchor={pos.anchor}
              fontSize={11}
              fontWeight={600}
              fill={theme.labelFill}
            >
              <tspan x={pos.x} dy={0}>
                {d.shortLabel}
              </tspan>
              <tspan
                x={pos.x}
                dy={14}
                fontSize={11}
                fontWeight={700}
                fill={theme.scoreFill}
              >
                {d.averageProficiency}%
              </tspan>
            </text>
          );
        })}
      </svg>
    </div>
  );
}
