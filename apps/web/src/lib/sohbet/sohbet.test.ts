// Chatbot'un saf parçaları (13. adım): kaynak metni, seçim, tarih denetimi, kararlar ve metinler.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calendarFromJson } from "../is-gunu";
import { calculationText, decide, OFF_TOPIC_TEXT, statusText, type ChatReading } from "./karar";
import { parseSourceMarkdown } from "./kaynak-metni";
import { fold, stems } from "./metin";
import { calendarChunks, documentsChunk, faqItems, knowledgeChunks, rulesChunk, sourceLabel, stepChunks, verifiedChunks, type Chunk } from "./parcalar";
import { contextBudget, DEFAULT_CONTEXT_CHARS, selectChunks } from "./secim";
import { findDates, unsupportedDates } from "./tarihler";

const root = new URL("../../../../../", import.meta.url);
const calendar = calendarFromJson(JSON.parse(readFileSync(new URL("data/akademik_takvim.json", root), "utf8")));

const chunk = (id: string, text: string, title = id): Chunk => ({ id, source: "Bilgi Merkezi", title, text, href: null });

const RULES = rulesChunk({ summer: { start: "06-01", end: "07-15" }, termLastDay: 10, workdays: 20, minDaysBefore: 20 });
const YEARS = calendarChunks(
  [{
    name: "2025-26",
    springFinalStart: "2026-06-17", springFinalEnd: "2026-06-30", springMakeupStart: "2026-07-08", springMakeupEnd: "2026-07-14",
    summerSchoolStart: null, summerSchoolEnd: null, summerSchoolExamsStart: null, summerSchoolExamsEnd: null, nextFallStart: "2026-09-14",
  }],
  [{ name: "Demokrasi ve Millî Birlik Günü", start: "2026-07-15", end: "2026-07-15", halfDay: false }],
);
const CHUNKS = [RULES, ...YEARS, chunk("adim-14", "Her iş günü için en az bir sayfa doldurulur; her sayfa imzalanır.", "14. adım: Defter")];

const reading = (r: Partial<ChatReading>): ChatReading => ({ tur: "cevap", cevap: null, kaynaklar: [], hesap: null, ...r });

describe("kaynak metni (data/kaynaklar)", () => {
  it("başlıkları, sayfaları ve metni ayırır; yorumu atar", () => {
    const md = "<!-- not -->\n\n## Madde 6: Staj dönemi (s. 1)\n\nMetin bir.\nİkinci satır.\n\n## Başlık sayfasız\n\nMetin iki.\n\n## Boş (s. 2)\n";
    expect(parseSourceMarkdown(md)).toEqual([
      { title: "Madde 6: Staj dönemi", page: 1, text: "Metin bir.\nİkinci satır." },
      { title: "Başlık sayfasız", page: null, text: "Metin iki." },
    ]);
  });

  it.each([["yonerge.md", 10], ["el_kitabi.md", 12]])("%s ayrıştırılır, her parçanın sayfası var", (file, count) => {
    const sections = parseSourceMarkdown(readFileSync(new URL(`data/kaynaklar/${file}`, root), "utf8"));
    expect(sections).toHaveLength(count);
    expect(sections.every((s) => s.page !== null && s.text.length > 50)).toBe(true);
  });

  it("komisyon sayfası: sekiz soru SSS'ye gider; sistemle çelişen ve bizde olmayan bilgiler yok", () => {
    const sections = parseSourceMarkdown(readFileSync(new URL("data/kaynaklar/komisyon_sayfasi.md", root), "utf8"));
    expect(sections).toHaveLength(21);
    expect(sections.every((s) => s.page === null)).toBe(true);
    const rows = sections.map((s, i) => ({ source: "KOMISYON_SAYFASI" as const, title: s.title, page: s.page, text: s.text, sortOrder: i + 1 }));
    expect(faqItems(rows)).toHaveLength(8);
    const text = sections.map((s) => s.text).join("\n");
    expect(text).not.toMatch(/10 gün önce|16 Temmuz|28 Ekim|@|Rapor bildir/);
  });
});

describe("metin", () => {
  it("Türkçe karakterleri katlar", () => {
    expect(fold("İŞ GÜNÜ Çalışma Ödeme")).toBe("is gunu calisma odeme");
  });

  it("kökler: ilk beş harf, staj ve soru sözcükleri atılır", () => {
    expect([...stems("Stajım kaç iş günü sürer? Başvurumu nasıl yaparım")]).toEqual(["gunu", "surer", "basvu", "yapar"]);
    expect(stems("odeme")).toEqual(stems("ödeme"));
  });
});

describe("parçalar", () => {
  it("kurallar parçası madde 21 ve 26'yı ayarlardan yazar", () => {
    expect(RULES.text).toContain("1 Haziran – 15 Temmuz");
    expect(RULES.text).toContain("tam 20 iş günüdür");
    expect(RULES.text).toContain("Başvuru, staj başlangıcından en az 20 gün önce yapılır");
    expect(RULES.text).toContain("başka kaynaklarda yazan farklı süreler (ör. 10 ya da 15 gün) bu sistemde geçerli değildir");
    expect(RULES.text).toContain("her ayın 10. gününe kadar");
  });

  it("takvim parçaları yılları, eksik güz başlangıcını ve tatilleri söyler", () => {
    const list = calendarChunks(
      [{ ...{ springFinalStart: null, springFinalEnd: null, springMakeupStart: "2027-07-01", springMakeupEnd: "2027-07-07" }, name: "2026-27", summerSchoolStart: null, summerSchoolEnd: null, summerSchoolExamsStart: null, summerSchoolExamsEnd: null, nextFallStart: null }],
      [{ name: "Cumhuriyet Bayramı", start: "2026-10-28", end: "2026-10-28", halfDay: true }],
    );
    expect(list[0].text).toContain("şu akademik yılların takvimi var: 2026-27");
    expect(list[1].text).toBe("2026-27 akademik yılı: bahar bütünleme sınavları: 01.07.2027 – 07.07.2027; 2027 güz yarıyılının başlangıcı henüz yayımlanmadı.");
    expect(YEARS[1].text).toContain("2026 güz yarıyılının başlangıcı: 14.09.2026");
    expect(list[2].text).toContain("- Cumhuriyet Bayramı: 28.10.2026 (yarım gün)");
  });

  it("yılın kendi güz başlangıcı bir önceki yılın kaydından yazılır", () => {
    const empty = { springFinalStart: null, springFinalEnd: null, springMakeupStart: null, springMakeupEnd: null, summerSchoolStart: null, summerSchoolEnd: null, summerSchoolExamsStart: null, summerSchoolExamsEnd: null };
    const list = calendarChunks([{ ...empty, name: "2026-27", nextFallStart: null }, { ...empty, name: "2025-26", nextFallStart: "2026-09-14" }], []);
    expect(list[1].text).toBe("2026-27 akademik yılı: 2026 güz yarıyılının başlangıcı: 14.09.2026; 2027 güz yarıyılının başlangıcı henüz yayımlanmadı.");
  });

  it("adımlar, evraklar, kaynaklar ve doğrulanmış cevaplar", () => {
    const [step] = stepChunks([{ number: 5, tag: "Planlama", title: "Tarihleri planla", description: "Açıklama.", actions: ["A", "B"], warnings: ["U"] }]);
    expect(step).toMatchObject({ id: "adim-5", href: "/bilgi-merkezi#adim-5", text: "Açıklama.\nYapılacaklar: A · B\nUyarılar: U" });
    expect(documentsChunk([{ shortName: "EK-2", title: "Form", formCode: "KDYS.FR.0298", version: null, url: "https://x", kinds: ["SUMMER", "TERM"], paidOnly: true }])?.text)
      .toBe("- EK-2: Form (KDYS.FR.0298); yaz ve dönem içi stajı, yalnızca ücretli staj; indirme: https://x");
    expect(documentsChunk([])).toBeNull();
    const [k] = knowledgeChunks([{ source: "YONERGE", title: "Madde 6", page: 1, text: "…", sortOrder: 4 }], { yonerge: "https://y.pdf", elKitabi: null, komisyonSayfasi: null });
    expect(k).toMatchObject({ id: "yonerge-4", source: "Yönerge", title: "Madde 6 (s. 1)", href: "https://y.pdf#page=1" });
    expect(knowledgeChunks([{ source: "EL_KITABI", title: "SGK", page: 9, text: "…", sortOrder: 1 }], { yonerge: null, elKitabi: null, komisyonSayfasi: null })[0].href).toBeNull();
    const [p] = knowledgeChunks([{ source: "KOMISYON_SAYFASI", title: "OBS kaydı", page: null, text: "…", sortOrder: 9 }], { yonerge: null, elKitabi: null, komisyonSayfasi: "https://k" });
    expect(p).toMatchObject({ id: "komisyon-sayfasi-9", source: "Komisyon sayfası", title: "OBS kaydı", href: "https://k" });
    const [v] = verifiedChunks([{ id: "q1", question: "Soru?", answer: "Cevap." }]);
    expect(v).toMatchObject({ id: "cevap-q1", source: "Komisyonun cevabı", title: "Soru?", text: "Cevap." });
    expect(sourceLabel(v)).toBe("Komisyonun cevabı");
    expect(sourceLabel(k)).toBe("Yönerge · Madde 6 (s. 1)");
  });
});

describe("sık sorulan sorular (GR-09)", () => {
  it("yalnızca komisyon sayfasının soru başlıkları, sırasıyla", () => {
    const row = (source: "KOMISYON_SAYFASI" | "EL_KITABI", title: string, sortOrder: number) => ({ source, title, page: null, text: "Cevap.", sortOrder });
    expect(faqItems([row("KOMISYON_SAYFASI", "İkinci?", 3), row("KOMISYON_SAYFASI", "OBS kaydı", 1), row("EL_KITABI", "Başka?", 1), row("KOMISYON_SAYFASI", "Birinci?", 2)]))
      .toEqual([{ id: "komisyon-sayfasi-2", question: "Birinci?", answer: "Cevap." }, { id: "komisyon-sayfasi-3", question: "İkinci?", answer: "Cevap." }]);
  });
});

describe("seçim", () => {
  const many = [
    RULES, YEARS[0],
    chunk("sgk", "e-Devlet'ten SGK işe giriş belgesini kontrol et.", "SGK"),
    chunk("defter", "Staj defteri her gün için bir sayfa.", "Defter"),
    chunk("video", "Video en az 10 dakika olmalı.", "Vlog"),
  ];

  it("sabit parçalar önce, sonra en ilgili; eşitlikte sıra korunur", () => {
    expect(selectChunks(many, "SGK girişimi nereden kontrol ederim?").map((c) => c.id)).toEqual(["kurallar", "takvim-yillar", "sgk", "defter", "video"]);
    expect(selectChunks(many, "videom kaç dakika olmalı").map((c) => c.id).slice(2, 3)).toEqual(["video"]);
  });

  it("bütçe dolunca daha az ilgili parçalar gitmez; sabitler her zaman gider", () => {
    const budget = [RULES, YEARS[0], many[2]].reduce((n, c) => n + c.title.length + c.text.length, 0);
    expect(selectChunks(many, "sgk", budget).map((c) => c.id)).toEqual(["kurallar", "takvim-yillar", "sgk"]);
  });

  it("bütçe ayarı", () => {
    expect(contextBudget("8000")).toBe(8000);
    expect(contextBudget(undefined)).toBe(DEFAULT_CONTEXT_CHARS);
    expect(contextBudget("az")).toBe(DEFAULT_CONTEXT_CHARS);
    expect(contextBudget("100")).toBe(DEFAULT_CONTEXT_CHARS);
  });
});

describe("tarih denetimi (GR-62)", () => {
  it("tarih biçimleri", () => {
    const d = findDates("14.09.2026, 2026-07-08, 3/8/2026, 15 Temmuz'da, 1 haziran 2027, 31.02.2026, 29 Şubat");
    expect([...d.full].sort()).toEqual(["2026-07-08", "2026-08-03", "2026-09-14", "2027-06-01"]);
    expect([...d.monthDay].sort()).toEqual(["02-29", "07-15"]);
  });

  it("kaynakta olan tarih geçer, olmayan yakalanır", () => {
    const sources = ["Güz yarıyılı 14.09.2026'da başlar.", "Yaz başvurusu 1 Haziran – 15 Temmuz."];
    expect(unsupportedDates("Güz 14 Eylül 2026'da başlıyor.", sources)).toEqual([]);
    expect(unsupportedDates("Başvuru 15 Temmuz 2027'ye kadar.", sources)).toEqual([]); // yıllık kural
    expect(unsupportedDates("Başvuru 15 Temmuz'a kadar, güz 14 Eylül'de.", sources)).toEqual([]);
    expect(unsupportedDates("2027 güz dönemi 13.09.2027'de başlar.", sources)).toEqual(["13.09.2027"]);
    expect(unsupportedDates("Defter 30 Ekim'e kadar teslim edilir.", sources)).toEqual(["30.10"]);
  });
});

describe("karar", () => {
  const ctx = { chunks: CHUNKS, calendar, workdays: 20 };

  it("konu dışı: sabit metin (GR-63)", () => {
    expect(decide(reading({ tur: "konu_disi", cevap: "Bilgi İşlem'e yaz." }), ctx)).toEqual({ outcome: "OFF_TOPIC", answer: OFF_TOPIC_TEXT, sourceIds: [], note: null });
  });

  it("kaynaklı cevap gösterilir, bilinmeyen kaynak atılır", () => {
    const d = decide(reading({ cevap: "Her iş günü için en az bir sayfa yazılır.", kaynaklar: ["adim-14", "uydurma"] }), ctx);
    expect(d).toEqual({ outcome: "ANSWERED", answer: "Her iş günü için en az bir sayfa yazılır.", sourceIds: ["adim-14"], note: null });
  });

  it("kaynaksız, boş ya da uydurma tarihli cevap komisyona gider (GR-61, GR-62, GR-64)", () => {
    expect(decide(reading({ cevap: "Bir sayfa.", kaynaklar: [] }), ctx).outcome).toBe("UNKNOWN");
    expect(decide(reading({ cevap: "  ", kaynaklar: ["adim-14"] }), ctx).outcome).toBe("UNKNOWN");
    const d = decide(reading({ cevap: "2026-27 güz dönemi 13 Eylül 2027'de başlar.", kaynaklar: ["takvim-2025-26"] }), ctx);
    expect(d).toMatchObject({ outcome: "UNKNOWN", answer: null, note: "Cevaptaki tarih kaynaklarda yok: 13.09.2027." });
    expect(decide(reading({ cevap: "Güz 14.09.2026'da başlar.", kaynaklar: ["takvim-2025-26"] }), ctx).outcome).toBe("ANSWERED");
    expect(decide(reading({ tur: "bilinmiyor" }), ctx).outcome).toBe("UNKNOWN");
  });

  it("başvuru durumu ve tarih hesabı kodla", () => {
    expect(decide(reading({ tur: "basvuru_durumu", cevap: "Komisyonda." }), ctx)).toMatchObject({ outcome: "STATUS", answer: null });
    const d = decide(reading({ tur: "tarih_hesabi", hesap: { baslangic: "2026-07-15", cumartesi: false } }), ctx);
    expect(d.outcome).toBe("CALCULATION");
    expect(d.answer).toContain("15.07.2026 Çarşamba tarihinde başlayan, cumartesi çalışılmayan 20 iş günlük yaz stajı 12.08.2026 Çarşamba tarihinde biter.");
  });
});

describe("tarih hesabı metni", () => {
  it("bayramı ve uyarıları yazar", () => {
    const text = calculationText({ baslangic: "2026-07-15", cumartesi: null }, calendar, 20);
    expect(text).toContain("Sayılmayan bayram günleri: 15.07.2026 (Demokrasi ve Millî Birlik Günü).");
    expect(text).toContain("pazartesi başlatılır");
    expect(text).toContain("Cumartesi çalışacaksan bunu da yaz");
  });

  it("takvimi olmayan yıl için uydurmaz, eksik olduğunu söyler", () => {
    expect(calculationText({ baslangic: "2030-07-01", cumartesi: false }, calendar, 20)).toContain("2030 yazı için akademik takvim henüz girilmemiş");
  });

  it("başlangıç yoksa ya da geçersizse sorar", () => {
    expect(calculationText(null, calendar, 20)).toContain("başlangıç tarihini yaz");
    expect(calculationText({ baslangic: "15 Temmuz", cumartesi: null }, calendar, 20)).toContain("başlangıç tarihini yaz");
    expect(calculationText({ baslangic: "2026-02-30", cumartesi: null }, calendar, 20)).toContain("Geçerli bir başlangıç tarihi gir.");
  });
});

describe("başvuru durumu metni (GR-67)", () => {
  const steps = [{ number: 9, statuses: ["COMMISSION_REVIEW"] }, { number: 7, statuses: ["NEEDS_FIX"] }];
  const base = { approvedAt: null, gradedAt: null, wrongItems: [] };

  it("komisyon onayı bekleyen başvuru", () => {
    expect(statusText("STUDENT", { ...base, status: "COMMISSION_REVIEW" }, steps)).toBe(
      "Başvurunun durumu: Komisyon onayı.\nBaşvurun komisyon onayı bekliyor.\nŞu an 9. adımdasın.\nAyrıntılar ve zaman çizelgesi \"Başvurum\" sayfasında.",
    );
    expect(statusText("STUDENT", { ...base, status: "COMMISSION_REVIEW", approvedAt: new Date() }, steps)).toContain("Komisyon başvurunu onayladı");
  });

  it("düzeltme bekleyen başvuru yanlış maddeleri sayar", () => {
    const text = statusText("STUDENT", { ...base, status: "NEEDS_FIX", wrongItems: [{ item: 7, reason: "Madde 7, firma telefonu: kısa numara." }] }, steps);
    expect(text).toContain("- Madde 7, firma telefonu: kısa numara.");
  });

  it("başvurusu olmayan öğrenci ve öğrenci olmayan kullanıcı", () => {
    expect(statusText("STUDENT", null, steps)).toContain("Henüz bir staj başvurun yok");
    expect(statusText("COMMISSION", null, steps)).toBe("Başvuru durumu yalnızca öğrenci hesabında gösterilir.");
    expect(statusText("STUDENT", { ...base, status: "TRANSFERRED", gradedAt: new Date() }, steps)).toContain("notunu girdi");
  });
});
