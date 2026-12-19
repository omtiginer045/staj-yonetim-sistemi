import { describe, expect, it } from "vitest";
import { expiresAt, hashToken, newToken, tokenLink, tokenState } from "./token";

describe("token", () => {
  it("tahmin edilemez ve her seferinde farklı", () => {
    const a = newToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/); // 32 bayt
    expect(newToken()).not.toBe(a);
  });
  it("veritabanında yalnızca özeti tutulur", () => {
    const token = newToken();
    expect(hashToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(token)).not.toContain(token);
    expect(hashToken(token)).toBe(hashToken(token));
  });
  it("süreler: doğrulama 24, şifre 48 saat", () => {
    const now = new Date("2026-12-18T10:00:00Z");
    expect(expiresAt("EMAIL_VERIFY", now).toISOString()).toBe("2026-12-19T10:00:00.000Z");
    expect(expiresAt("SET_PASSWORD", now).toISOString()).toBe("2026-12-20T10:00:00.000Z");
  });
  it("durum", () => {
    const now = new Date("2026-12-18T10:00:00Z");
    const later = new Date("2026-12-18T11:00:00Z");
    expect(tokenState({ expiresAt: later, usedAt: null }, now)).toBe("gecerli");
    expect(tokenState({ expiresAt: now, usedAt: null }, now)).toBe("suresi-dolmus");
    expect(tokenState({ expiresAt: later, usedAt: now }, now)).toBe("kullanilmis");
  });
  it("bağlantı", () => {
    expect(tokenLink("https://ornek.app/", "/dogrula", "a+b")).toBe("https://ornek.app/dogrula?token=a%2Bb");
  });
});
