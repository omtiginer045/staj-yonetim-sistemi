// Demo: sahte onay belgesi (GR-25; rapor 11, karar 7). Demoda dosya yüklenmez (yayına gerçek belge girmesin);
// komisyon "örnek onay belgesi" eklediğinde bu küçük PDF üretilir. Bağımlılık yok: PDF elle yazılır.
// Standart Helvetica yalnızca Latin-1 kapsar; Türkçe harfler ASCII karşılıklarına çevrilir.

const ASCII: Record<string, string> = { ç: "c", Ç: "C", ğ: "g", Ğ: "G", ı: "i", İ: "I", ö: "o", Ö: "O", ş: "s", Ş: "S", ü: "u", Ü: "U", â: "a", Â: "A" };

export function toAscii(text: string): string {
  return text.replace(/[çÇğĞıİöÖşŞüÜâÂ]/g, (ch) => ASCII[ch]).replace(/[^\x20-\x7E]/g, "?");
}

const escapePdf = (text: string) => toAscii(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

/** Tek sayfalık A4 PDF; satırlar yukarıdan aşağı yazılır, ilki büyük ve kalın. */
export function simplePdf(lines: string[]): Uint8Array {
  const text = lines
    .map((line, i) => (i === 0 ? `BT /F2 18 Tf 72 760 Td (${escapePdf(line)}) Tj ET` : `BT /F1 12 Tf 72 ${730 - i * 22} Td (${escapePdf(line)}) Tj ET`))
    .join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${Buffer.byteLength(text, "latin1")} >>\nstream\n${text}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf, "latin1"));
}

export function demoApprovalLetter(input: { studentName: string; studentNumber: string | null; companyName: string | null; period: string; date: string }): Uint8Array {
  return simplePdf([
    "DEMO - SAHTE ONAY BELGESI",
    "Bu belge Staj Yonetim Sistemi demosu icin uretilmistir; resmi degildir.",
    "",
    `Ogrenci: ${input.studentName}${input.studentNumber ? ` (${input.studentNumber})` : ""}`,
    `Firma: ${input.companyName ?? "-"}`,
    `Staj tarihleri: ${input.period}`,
    "",
    "Yukarida bilgileri yazili ogrencinin zorunlu staj basvurusu",
    "staj komisyonunca uygun gorulmustur.",
    "",
    `Tarih: ${input.date}`,
    "Staj Komisyonu (imza yerine demo)",
  ]);
}
