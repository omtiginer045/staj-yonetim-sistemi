import { describe, expect, it } from "vitest";
import { DEFAULT_CHECK_ITEMS, nextRulesetVersion, planRuleset, withTitle } from "./kural-seti";

const current = DEFAULT_CHECK_ITEMS.map((i) => ({ ...i, isActive: true }));
const all = new Set(current.map((i) => i.number));
const titles = new Map(current.map((i) => [i.number, i.title]));

describe("kontrol maddeleri (GR-82)", () => {
  it("25 madde; 23 ve 24 yok", () => {
    expect(current).toHaveLength(25);
    expect(all.has(23) || all.has(24)).toBe(false);
  });
  it("değişiklikler sayılır ve yeni set kurulur", () => {
    const plan = planRuleset(current, new Set([...all].filter((n) => n !== 9)), new Map(titles).set(5, " Firma ünvanı "));
    expect(plan).toMatchObject({ ok: true, changes: ["Madde 5 başlığı: Firma adı → Firma ünvanı", "Madde 9 kapatıldı: Çalışan sayısı"] });
    expect(plan.ok && plan.items.find((i) => i.number === 9)?.isActive).toBe(false);
  });
  it("madde 0 kapatılamaz; değişiklik yoksa ve başlık boşsa yayımlanmaz", () => {
    expect(planRuleset(current, new Set([...all].filter((n) => n !== 0)), titles)).toMatchObject({ ok: false, message: expect.stringContaining("Madde 0") });
    expect(planRuleset(current, all, titles)).toMatchObject({ ok: false, message: "Değişiklik yok." });
    expect(planRuleset(current, all, new Map(titles).set(5, " "))).toMatchObject({ ok: false, message: expect.stringContaining("Madde 5") });
  });
  it("sürüm numarası sayı olarak artar", () => {
    expect(nextRulesetVersion(["1", "2", "10"])).toBe("11");
  });
  it("değiştirilen başlık gerekçeye yazılır; varsayılan başlıkta gerekçe aynen kalır", () => {
    expect(withTitle("Madde 5, firma adı: alan boş.", { number: 5, title: "Firma ünvanı: tam yazılmalı" })).toBe("Madde 5, Firma ünvanı: alan boş.");
    expect(withTitle("Madde 5, firma adı: alan boş.", { number: 5, title: "Firma adı" })).toBe("Madde 5, firma adı: alan boş.");
    expect(withTitle("Beklenmeyen biçim", { number: 5, title: "Firma ünvanı" })).toBe("Beklenmeyen biçim");
  });
});
