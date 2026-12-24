import { describe, expect, it } from "vitest";
import { splitReason } from "./gerekce";

describe("denetim gerekçesini başlık ve metne ayırma", () => {
  it("servisin biçimi: madde, konu ve açıklama", () => {
    expect(splitReason(7, "Madde 7, firma telefonu: 612 1400 kısa numara; 10 haneli numara yazılmalı."))
      .toEqual({ title: "Firma telefonu", text: "612 1400 kısa numara; 10 haneli numara yazılmalı." });
  });
  it("Türkçe büyük harf ve ilk iki noktadan sonrası korunur", () => {
    expect(splitReason(20, "Madde 20, imza: saat 10:30: imza yok.")).toEqual({ title: "İmza", text: "Saat 10:30: imza yok." });
  });
  it("beklenmeyen biçimde metin olduğu gibi kalır", () => {
    expect(splitReason(3, "TC okunamadı.")).toEqual({ title: "Madde 3", text: "TC okunamadı." });
    expect(splitReason(3, "Madde 4, ad: boş.")).toEqual({ title: "Madde 3", text: "Madde 4, ad: boş." });
  });
});
