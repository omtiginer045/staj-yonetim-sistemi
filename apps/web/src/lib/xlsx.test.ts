import { crc32, inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildXlsx, columnName, xmlEscape, zip } from "./xlsx";

/** Testler için küçük zip okuyucu: merkezi dizinden dosyaları çıkarır, CRC'yi doğrular. */
function unzip(bytes: Uint8Array): Record<string, string> {
  const buf = Buffer.from(bytes);
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  const out: Record<string, string> = {};
  for (let i = 0; i < count; i++) {
    expect(buf.readUInt32LE(p)).toBe(0x02014b50);
    const crc = buf.readUInt32LE(p + 16);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const offset = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString("utf8");
    const localNameLen = buf.readUInt16LE(offset + 26);
    const data = inflateRawSync(buf.subarray(offset + 30 + localNameLen, offset + 30 + localNameLen + size));
    expect(crc32(data)).toBe(crc);
    out[name] = data.toString("utf8");
    p += 46 + nameLen;
  }
  return out;
}

describe("xlsx", () => {
  it("sütun adları", () => {
    expect([0, 1, 25, 26, 27, 51, 52].map(columnName)).toEqual(["A", "B", "Z", "AA", "AB", "AZ", "BA"]);
  });
  it("XML kaçırma ve geçersiz karakterler", () => {
    expect(xmlEscape(`Ar & Ge <"Ltd">\u0001`)).toBe("Ar &amp; Ge &lt;&quot;Ltd&quot;&gt;");
  });
  it("zip arşivi geri okunur, CRC doğru", () => {
    expect(unzip(zip({ "a.txt": "merhaba", "klasör/b.txt": "ğüşiöç" }))).toEqual({ "a.txt": "merhaba", "klasör/b.txt": "ğüşiöç" });
  });
  it("çalışma kitabı: gerekli parçalar, kalın başlık, metin ve sayı hücreleri", () => {
    const files = unzip(buildXlsx("Staj listesi", [["Sıra", "Ad soyad"], [1, "Ayşe Örnek"], [2, null]], [6, 20]));
    expect(Object.keys(files).sort()).toEqual(
      ["[Content_Types].xml", "_rels/.rels", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml"].sort(),
    );
    const sheet = files["xl/worksheets/sheet1.xml"];
    expect(sheet).toContain('<c r="A1" s="1" t="inlineStr"><is><t xml:space="preserve">Sıra</t></is></c>');
    expect(sheet).toContain('<c r="A2"><v>1</v></c>');
    expect(sheet).toContain('<t xml:space="preserve">Ayşe Örnek</t>');
    expect(sheet).toContain('<c r="B3"/>');
    expect(sheet).toContain('<col min="2" max="2" width="20" customWidth="1"/>');
    expect(files["xl/workbook.xml"]).toContain('name="Staj listesi"');
  });
  it("aynı girdi aynı dosyayı üretir", () => {
    expect(Buffer.from(buildXlsx("S", [["a"]])).equals(Buffer.from(buildXlsx("S", [["a"]])))).toBe(true);
  });
});
