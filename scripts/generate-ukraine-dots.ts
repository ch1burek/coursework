import fs from "node:fs";
import path from "node:path";

import { geoArea, geoContains, geoMercator, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";

const ROOT = process.cwd();
const INPUT = path.join(ROOT, "data", "ukraine.geojson");
const OUTPUT = path.join(ROOT, "src", "components", "map", "ukraine-dots.ts");
const PREVIEW = path.join(ROOT, "data", "ukraine-map-preview.svg");

const WIDTH = 1000;
const HEIGHT = 680;
const GRID_STEP = 11;
const DOT_RADIUS = 1.35;

type UkraineProperties = {
  shapeName?: string;
  shapeISO?: string;
};

function reverseRing(ring: Position[]): Position[] {
  return [...ring].reverse();
}

function normalizeGeometry(geometry: Geometry): Geometry {
  if (geometry.type === "Polygon") {
    return {
      type: "Polygon",
      coordinates: geometry.coordinates.map(reverseRing),
    };
  }

  if (geometry.type === "MultiPolygon") {
    return {
      type: "MultiPolygon",
      coordinates: geometry.coordinates.map((polygon) =>
        polygon.map(reverseRing)
      ),
    };
  }

  return geometry;
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function main() {
  if (!fs.existsSync(INPUT)) {
    throw new Error(
      `Не знайдено ${path.relative(ROOT, INPUT)}. Покладіть офіційний GeoJSON України у data/ukraine.geojson.`
    );
  }

  const parsed = JSON.parse(
    fs.readFileSync(INPUT, "utf8")
  ) as FeatureCollection<Geometry, UkraineProperties>;

  if (parsed.type !== "FeatureCollection" || parsed.features.length === 0) {
    throw new Error("data/ukraine.geojson не є FeatureCollection із геометрією");
  }

  const original = parsed.features[0] as Feature<Geometry, UkraineProperties>;

  // d3-geo працює зі сферичною орієнтацією кілець. У geoBoundaries контур
  // Ukraine ADM0 записаний у зворотному напрямку, тому geoArea повертає
  // майже всю сферу. Розвертаємо кільця, щоб geoContains/fitSize працювали.
  const needsReverse = geoArea(original) > Math.PI * 2;
  const feature: Feature<Geometry, UkraineProperties> = needsReverse
    ? { ...original, geometry: normalizeGeometry(original.geometry) }
    : original;

  if (!geoContains(feature, [30.5234, 50.4501])) {
    throw new Error(
      "Після нормалізації Київ не потрапляє в контур — перевірте data/ukraine.geojson"
    );
  }

  const projection = geoMercator().fitSize([WIDTH, HEIGHT], feature);
  const scale = projection.scale();
  const translate = projection.translate();
  const invert = projection.invert;

  if (!invert) {
    throw new Error("Проєкція не підтримує invert()");
  }

  const dots: Array<[number, number]> = [];

  for (let y = GRID_STEP / 2; y <= HEIGHT; y += GRID_STEP) {
    for (let x = GRID_STEP / 2; x <= WIDTH; x += GRID_STEP) {
      const lonLat = invert([x, y]);

      if (!lonLat || !Number.isFinite(lonLat[0]) || !Number.isFinite(lonLat[1])) {
        continue;
      }

      if (geoContains(feature, lonLat)) {
        dots.push([round(x, 1), round(y, 1)]);
      }
    }
  }

  if (dots.length < 500) {
    throw new Error(
      `Отримано лише ${dots.length} точок — схоже, контур або проєкція некоректні`
    );
  }

  const pointRows: string[] = [];

  for (let index = 0; index < dots.length; index += 12) {
    const row = dots
      .slice(index, index + 12)
      .map(([x, y]) => `[${x}, ${y}]`)
      .join(", ");

    pointRows.push(`  ${row},`);
  }

  const output = `// Згенеровано скриптом scripts/generate-ukraine-dots.ts з data/ukraine.geojson.
// Не редагуйте вручну: виконайте \`npm run map:generate\`.
export const UKRAINE_MAP_WIDTH = ${WIDTH};
export const UKRAINE_MAP_HEIGHT = ${HEIGHT};
export const UKRAINE_PROJECTION = {
  scale: ${round(scale, 4)},
  translate: [${round(translate[0], 2)}, ${round(translate[1], 2)}] as const,
} as const;

export type MapPoint = readonly [number, number];

export const UKRAINE_DOTS: readonly MapPoint[] = [
${pointRows.join("\n")}
];
`;

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, output, "utf8");

  const outline = geoPath(projection)(feature) ?? "";
  const dotPath = dots
    .map(([x, y]) => `M${x - DOT_RADIUS} ${y}a${DOT_RADIUS} ${DOT_RADIUS} 0 1 0 ${DOT_RADIUS * 2} 0a${DOT_RADIUS} ${DOT_RADIUS} 0 1 0 ${-DOT_RADIUS * 2} 0`)
    .join("");

  const preview = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#f7f9fc"/>
  <path d="${outline}" fill="#eef3ff" stroke="#1f5bff" stroke-opacity="0.22" stroke-width="1.5"/>
  <path d="${dotPath}" fill="#1f5bff" fill-opacity="0.2"/>
</svg>
`;

  fs.mkdirSync(path.dirname(PREVIEW), { recursive: true });
  fs.writeFileSync(PREVIEW, preview, "utf8");

  console.log(
    `Готово: ${dots.length} точок, ${path.relative(ROOT, OUTPUT)}, ${path.relative(ROOT, PREVIEW)}`
  );
  console.log(`Кордони: scale=${round(scale, 2)}, translate=[${round(translate[0], 2)}, ${round(translate[1], 2)}]`);
}

main();
