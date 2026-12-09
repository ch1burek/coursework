import { geoMercator } from "d3-geo";

import { cn } from "@/lib/utils";

import {
  UKRAINE_DOTS,
  UKRAINE_MAP_HEIGHT,
  UKRAINE_MAP_WIDTH,
  UKRAINE_PROJECTION,
} from "./ukraine-dots";

export type MapCity = {
  id: number;
  slug: string;
  name: string;
  lat: number;
  lon: number;
  status: "active" | "soon";
};

type Offset = {
  dx: number;
  dy: number;
  anchor: "start" | "end";
};

// Ручні зсуви підписів, щоб великі міста не перекривали сусідні точки.
const labelOffsets: Record<string, Offset> = {
  kyiv: { dx: 18, dy: -12, anchor: "start" },
  lviv: { dx: 16, dy: 6, anchor: "start" },
  vinnytsia: { dx: 16, dy: 6, anchor: "start" },
  zhytomyr: { dx: -16, dy: -10, anchor: "end" },
  odesa: { dx: 16, dy: 6, anchor: "start" },
  dnipro: { dx: 16, dy: 6, anchor: "start" },
  kharkiv: { dx: -16, dy: -10, anchor: "end" },
};

const defaultOffset: Offset = { dx: 16, dy: 6, anchor: "start" };

const projection = geoMercator()
  .scale(UKRAINE_PROJECTION.scale)
  .translate([...UKRAINE_PROJECTION.translate]);

// Один path замість тисяч <circle>: менше DOM і менший HTML.
const DOTS_PATH = UKRAINE_DOTS.map(([x, y]) => `M${x} ${y}h0.01`).join(
  ""
);

export function UkraineMap({
  cities,
  selectedCityId,
  className,
}: {
  cities: MapCity[];
  selectedCityId?: number;
  className?: string;
}) {
  const projected = cities
    .map((city) => {
      const point = projection([city.lon, city.lat]);

      if (!point) {
        return null;
      }

      return {
        ...city,
        x: point[0],
        y: point[1],
        offset: labelOffsets[city.slug] ?? defaultOffset,
      };
    })
    .filter((city): city is NonNullable<typeof city> => city !== null);

  return (
    <svg
      viewBox={`0 0 ${UKRAINE_MAP_WIDTH} ${UKRAINE_MAP_HEIGHT}`}
      className={cn("h-auto w-full", className)}
      role="img"
      aria-label="Карта України з містами, де працює сервіс"
    >
      <defs>
        <radialGradient id="ukraine-map-glow" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.1" />
          <stop offset="70%" stopColor="var(--brand)" stopOpacity="0.02" />
          <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect
        width={UKRAINE_MAP_WIDTH}
        height={UKRAINE_MAP_HEIGHT}
        fill="url(#ukraine-map-glow)"
      />

      <path
        d={DOTS_PATH}
        stroke="var(--brand)"
        strokeOpacity="0.3"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      {projected.map((city) => {
        const isSelected = city.id === selectedCityId;
        const isActive = city.status === "active";

        return (
          <g key={city.id}>
            {isActive && (
              <circle
                cx={city.x}
                cy={city.y}
                r="17"
                fill="var(--brand)"
                className="map-marker-pulse"
              />
            )}

            {isSelected && (
              <circle
                cx={city.x}
                cy={city.y}
                r="14"
                fill="none"
                stroke="var(--brand)"
                strokeWidth="2"
                strokeOpacity="0.55"
              />
            )}

            <circle
              cx={city.x}
              cy={city.y}
              r={isActive ? 7.5 : 6.5}
              fill={isActive ? "var(--brand)" : "var(--background)"}
              stroke={isActive ? "var(--background)" : "var(--muted-foreground)"}
              strokeWidth={isActive ? 3 : 2}
              strokeDasharray={isActive ? undefined : "2 2.6"}
            />

            <text
              x={city.x + city.offset.dx}
              y={city.y + city.offset.dy}
              textAnchor={city.offset.anchor}
              className="map-label"
              fontWeight={isSelected ? 700 : 600}
              fill={isActive ? "var(--foreground)" : "var(--muted-foreground)"}
              paintOrder="stroke"
              stroke="var(--background)"
              strokeWidth="5"
              strokeLinejoin="round"
            >
              {city.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
