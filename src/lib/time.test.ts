import { describe, expect, it } from "vitest";

import { formatDate } from "./format";
import { KYIV_TIME_ZONE, startOfDayInTimeZone, startOfDayWithOffset } from "./time";

const kyivClock = new Intl.DateTimeFormat("uk-UA", {
  timeZone: KYIV_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

describe("startOfDayInTimeZone", () => {
  it("бере зимовий зсув Києва (UTC+2)", () => {
    const start = startOfDayInTimeZone(new Date("2026-12-06T22:30:00Z"));

    expect(start.toISOString()).toBe("2026-12-06T22:00:00.000Z");
    expect(kyivClock.format(start)).toBe("00:00");
  });

  it("бере літній зсув Києва (UTC+3)", () => {
    const start = startOfDayInTimeZone(new Date("2026-07-01T00:30:00Z"));

    expect(start.toISOString()).toBe("2026-06-30T21:00:00.000Z");
    expect(kyivClock.format(start)).toBe("00:00");
  });

  it("не зсуває добу на переході на літній час", () => {
    const start = startOfDayInTimeZone(new Date("2026-03-29T12:00:00Z"));

    expect(start.toISOString()).toBe("2026-03-28T22:00:00.000Z");
    expect(kyivClock.format(start)).toBe("00:00");
  });
});

describe("startOfDayWithOffset", () => {
  it("повертає початок попередньої доби", () => {
    const start = startOfDayWithOffset(new Date("2026-07-01T00:30:00Z"), -1);

    expect(start.toISOString()).toBe("2026-06-29T21:00:00.000Z");
  });

  it("переходить через межу місяця", () => {
    const start = startOfDayWithOffset(new Date("2026-12-01T10:00:00Z"), -6);

    expect(start.toISOString()).toBe("2026-11-24T22:00:00.000Z");
  });

  it("враховує зміну зсуву після переходу на літній час", () => {
    const start = startOfDayWithOffset(new Date("2026-03-29T12:00:00Z"), 1);

    expect(start.toISOString()).toBe("2026-03-29T21:00:00.000Z");
  });
});

describe("formatDate", () => {
  it("показує дату за київським часом, а не за UTC", () => {
    expect(formatDate("2026-12-06T22:30:00Z")).toBe("07.12.2026");
  });
});
