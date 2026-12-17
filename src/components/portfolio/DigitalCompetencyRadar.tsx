import type { DigitalDomainSummary } from "@/lib/portfolio-data";

interface DigitalCompetencyRadarProps {
  domains: DigitalDomainSummary[];
}

const CENTER_X = 220;
const CENTER_Y = 172;
const MAX_RADIUS = 104;
const RING_LEVELS = [25, 50, 75, 100];

const LABEL_LAYOUT: Array<{
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}> = [
  { x: 220, y: 36, anchor: "middle" },
  { x: 324, y: 112, anchor: "start" },
  { x: 324, y: 224, anchor: "start" },
  { x: 220, y: 302, anchor: "middle" },
  { x: 116, y: 224, anchor: "end" },
  { x: 116, y: 112, anchor: "end" },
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
}: DigitalCompetencyRadarProps) {
  const safeDomains = domains.slice(0, 6);
  const ariaSummary = safeDomains
    .map((d) => `${d.shortLabel}: ${d.averageProficiency}%`)
    .join(", ");

  const dataPoints = safeDomains.map((d, idx) =>
    getVertexPoint(idx, Math.max(0, Math.min(100, d.averageProficiency)) / 100),
  );
  const polygonPoints = dataPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">
          Biểu đồ Radar 6 miền năng lực số
        </h3>
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
          TT 02/2025/TT-BGDĐT
        </span>
      </div>

      <svg
        viewBox="0 0 440 340"
        role="img"
        aria-label={`Biểu đồ 6 miền năng lực số: ${ariaSummary}`}
        className="mx-auto h-auto w-full max-w-[440px]"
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
              stroke="#cbd5e1"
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
              stroke="#cbd5e1"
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
            fill="#64748b"
          >
            {level}%
          </text>
        ))}

        {/* Filled competency polygon */}
        {dataPoints.length === 6 && (
          <polygon
            points={polygonPoints}
            fill="rgba(29, 78, 216, 0.18)"
            stroke="#1d4ed8"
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
            fill="#1d4ed8"
            stroke="#ffffff"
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
              fill="#0f172a"
            >
              <tspan x={pos.x} dy={0}>
                {d.shortLabel}
              </tspan>
              <tspan
                x={pos.x}
                dy={14}
                fontSize={11}
                fontWeight={700}
                fill="#1d4ed8"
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
