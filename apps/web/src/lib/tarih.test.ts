import { describe, expect, it } from "vitest";
import { formatInstant } from "./tarih";

describe("formatInstant", () => {
  it("zaman damgasını Türkiye saatine göre gün olarak yazar", () => {
    // 19 Aralık 23:30 UTC, Türkiye'de 20 Aralık 02:30
    expect(formatInstant(new Date("2026-12-19T23:30:00Z"))).toBe("20.12.2026");
  });
});
