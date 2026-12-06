export const KYIV_TIME_ZONE = "Europe/Kyiv";

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatterCache.get(timeZone);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  formatterCache.set(timeZone, formatter);

  return formatter;
}

function partsInTimeZone(date: Date, timeZone: string): ZonedParts {
  const parts: Record<string, number> = {};

  for (const part of partsFormatter(timeZone).formatToParts(date)) {
    if (part.type !== "literal") {
      parts[part.type] = Number(part.value);
    }
  }

  return parts as ZonedParts;
}

/**
 * Різниця між «настінним» часом у часовому поясі та UTC для конкретного моменту.
 */
function offsetMs(date: Date, timeZone: string): number {
  const parts = partsInTimeZone(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );

  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Початок доби в заданому часовому поясі (за замовчуванням — Київ).
 * Повертає момент UTC, який відповідає 00:00 за місцевим часом.
 */
export function startOfDayInTimeZone(
  date: Date,
  timeZone: string = KYIV_TIME_ZONE
): Date {
  const parts = partsInTimeZone(date, timeZone);
  const utcMidnight = Date.UTC(parts.year, parts.month - 1, parts.day);

  return resolveLocalMidnight(utcMidnight, timeZone);
}

/**
 * Початок доби зі зсувом у календарних днях (наприклад, `-6` — тиждень тому).
 */
export function startOfDayWithOffset(
  date: Date,
  dayOffset: number,
  timeZone: string = KYIV_TIME_ZONE
): Date {
  const parts = partsInTimeZone(date, timeZone);
  const utcMidnight = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day + dayOffset
  );

  return resolveLocalMidnight(utcMidnight, timeZone);
}

function resolveLocalMidnight(utcGuess: number, timeZone: string): Date {
  // Два проходи: перший враховує зсув у «наївному» UTC, другий уточнює його
  // для випадків переходу на літній/зимовий час.
  const firstPass = new Date(
    utcGuess - offsetMs(new Date(utcGuess), timeZone)
  );

  return new Date(utcGuess - offsetMs(firstPass, timeZone));
}
