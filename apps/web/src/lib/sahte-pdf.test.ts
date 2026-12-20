import { describe, expect, it } from "vitest";
import { demoApprovalLetter, simplePdf, toAscii } from "./sahte-pdf";

describe("sahte PDF", () => {
  it("Türkçe harfler ASCII'ye çevrilir", () => {
    expect(toAscii("Çağrı Işık Şüpheli Öğün")).toBe("Cagri Isik Supheli Ogun");
  });
  it("geçerli PDF iskeleti: başlık, xref adresleri doğru, parantezler kaçırılmış", () => {
    const pdf = Buffer.from(simplePdf(["Baslik", "Firma (A.S.)"])).toString("latin1");
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdf).toContain("(Firma \\(A.S.\\)) Tj");
    const xref = Number(/startxref\n(\d+)/.exec(pdf)![1]);
    expect(pdf.slice(xref, xref + 4)).toBe("xref");
    const offsets = [...pdf.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    offsets.forEach((o, i) => expect(pdf.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`));
  });
  it("onay belgesi 'DEMO - SAHTE' yazar", () => {
    expect(Buffer.from(demoApprovalLetter({ studentName: "Ayşe", studentNumber: "1", companyName: "X", period: "a", date: "b" })).toString("latin1")).toContain("DEMO - SAHTE ONAY BELGESI");
  });
});
