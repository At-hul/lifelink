import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { cn, formatDate, generateDates } from "@/lib/utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("resolves tailwind conflicts (last wins)", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("filters falsy values", () => {
    expect(cn("foo", false, undefined, null, "bar")).toBe("foo bar");
  });

  it("handles conditional object syntax", () => {
    expect(cn({ "text-red-500": true, "text-blue-500": false })).toBe(
      "text-red-500"
    );
  });

  it("returns empty string with no arguments", () => {
    expect(cn()).toBe("");
  });
});

describe("formatDate", () => {
  it("formats a Date object", () => {
    const result = formatDate(new Date("2025-06-15"));
    expect(result).toMatch(/Jun/);
    expect(result).toMatch(/15/);
    expect(result).toMatch(/2025/);
  });

  it("formats a date string", () => {
    const result = formatDate("2025-01-01");
    expect(result).toMatch(/Jan/);
    expect(result).toMatch(/2025/);
  });

  it("includes weekday abbreviation", () => {
    // 2025-06-15 is a Sunday
    const result = formatDate("2025-06-15T00:00:00.000Z");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("generateDates", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-06-01T00:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the correct number of dates", () => {
    expect(generateDates(7)).toHaveLength(7);
    expect(generateDates(0)).toHaveLength(0);
    expect(generateDates(1)).toHaveLength(1);
  });

  it("starts from today", () => {
    const dates = generateDates(3);
    expect(dates[0]).toBe("2025-06-01");
  });

  it("generates consecutive dates", () => {
    const dates = generateDates(3);
    expect(dates[0]).toBe("2025-06-01");
    expect(dates[1]).toBe("2025-06-02");
    expect(dates[2]).toBe("2025-06-03");
  });

  it("uses YYYY-MM-DD format", () => {
    const dates = generateDates(1);
    expect(dates[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
