import { describe, expect, it } from "vitest";
import { buildNotifications, formatDay, itemLine, studentMessage, type Recipient, type StatusChangeContext } from "./sablonlar";

const person = (id: string, role: Recipient["role"], extra: Partial<Recipient> = {}): Recipient => ({
  id, name: id, email: `${id}@example.com`, role, unitIsDemo: false, emailNotifications: true,
  telegramChatId: null, telegramNotifications: false, ...extra,
});

function ctx(from: StatusChangeContext["from"], to: StatusChangeContext["to"], extra: Partial<StatusChangeContext> = {}): StatusChangeContext {
  return {
    type: "STATUS_CHANGED", from, to, note: null,
    internship: { id: "i1", kind: "SUMMER", companyName: "Kurgu Yazılım", startDate: "2026-07-20", endDate: "2026-08-14" },
    student: { ...person("ogrenci", "STUDENT"), studentNumber: "202213709001" },
    advisor: person("danisman", "ADVISOR"),
    commission: [person("komisyon1", "COMMISSION"), person("komisyon2", "COMMISSION")],
    check: null, objections: [], fixDocuments: [], ...extra,
  };
}

describe("itemLine", () => {
  it("CLAUDE.md'deki biçim: Madde 7, firma telefonu: gerekçe", () => {
    expect(itemLine({ item: 7, title: "Firma telefonu", reason: "612 1400 kısa numara; 10 haneli numara yazılmalı." }))
      .toBe("Madde 7, firma telefonu: 612 1400 kısa numara; 10 haneli numara yazılmalı.");
  });
  it("servisin gerekçesi zaten önekliyse olduğu gibi kalır", () => {
    const reason = "Madde 1, öğrenci numarası: 201213709045 yılı 2015'ten önce.";
    expect(itemLine({ item: 1, title: "Öğrenci numarası", reason })).toBe(reason);
    expect(itemLine({ item: 1, title: "Öğrenci numarası", reason: "Madde 12 ile çelişiyor." })).toBe("Madde 1, öğrenci numarası: Madde 12 ile çelişiyor.");
  });
  it("başlıktaki iki noktadan sonrası atılır, Türkçe küçük harf", () => {
    expect(itemLine({ item: 19, title: "Kaşe: var, ıslak, resim olarak yapıştırılmamış", reason: "Kaşe yok." })).toBe("Madde 19, kaşe: Kaşe yok.");
    expect(itemLine({ item: 25, title: "İmza", reason: "x" })).toBe("Madde 25, imza: x");
    expect(itemLine({ item: 3, title: "TC kimlik numarası", reason: "x" })).toBe("Madde 3, TC kimlik numarası: x");
  });
});

describe("formatDay", () => {
  it("YYYY-MM-DD → GG.AA.YYYY", () => {
    expect(formatDay("2026-07-20")).toBe("20.07.2026");
    expect(formatDay(null)).toBe("—");
  });
});

describe("öğrenci metinleri", () => {
  it("başvuru alındı", () => {
    expect(studentMessage(ctx("DRAFT", "AI_CHECK")).title).toBe("Başvurun alındı");
  });
  it("denetimde yanlış maddeler tek tek, maddeyle ve gerekçeyle", () => {
    const m = studentMessage(ctx("AI_CHECK", "NEEDS_FIX", {
      check: { rulesetDefined: true, formType: "EK-1", wrong: [
        { item: 7, title: "Firma telefonu", reason: "Madde 7, firma telefonu: 612 1400 kısa numara." },
        { item: 26, title: "Staj tarihleri uygun mu (20 iş günü, takvim)", reason: "19 iş günü." },
      ] },
    }));
    expect(m.body).toContain("2 maddeyi yanlış buldu");
    expect(m.body).toContain("• Madde 7, firma telefonu: 612 1400 kısa numara.");
    expect(m.body).toContain("• Madde 26, staj tarihleri uygun mu (20 iş günü, takvim): 19 iş günü.");
  });
  it("denetim sonucu yoksa (belge okunamadı) not gösterilir", () => {
    const m = studentMessage(ctx("AI_CHECK", "NEEDS_FIX", { note: "Belge okunamadı: dosya bozuk." }));
    expect(m.title).toBe("Belgen denetlenemedi");
    expect(m.body).toContain("Belge okunamadı: dosya bozuk.");
  });
  it("EK-1A: kural seti tanımlı değil, reddedilmedi", () => {
    const m = studentMessage(ctx("AI_CHECK", "COMMISSION_REVIEW", { check: { rulesetDefined: false, formType: "EK-1A", wrong: [] } }));
    expect(m.body).toContain("EK-1A");
    expect(m.body).toContain("reddedilmedi");
  });
  it("belge modele gönderilmediyse 'hata bulunmadı' denmez", () => {
    const m = studentMessage(ctx("AI_CHECK", "COMMISSION_REVIEW", { check: null, note: "Belge yapay zekâya gönderilmedi." }));
    expect(m.title).toBe("Belgen komisyona iletildi");
    expect(m.body).toContain("Belge yapay zekâya gönderilmedi.");
    expect(m.body).not.toContain("doğru buldu");
  });
  it("komisyon reddi gerekçeyi taşır", () => {
    expect(studentMessage(ctx("COMMISSION_REVIEW", "NEEDS_FIX", { note: "Kaşe okunmuyor." })).body).toContain("Gerekçe: Kaşe okunmuyor.");
  });
  it("aktarım: GR-52'deki metin", () => {
    expect(studentMessage(ctx("APPROVED", "TRANSFERRED")).body).toBe("Staj komisyonu tamamladı, danışmanının not girişi bekleniyor.");
  });
  it("bilinmeyen geçiş genel metinle bildirilir (her durum değişikliği, GR-70)", () => {
    const m = studentMessage(ctx("TRANSFERRED", "GRADE_PENDING", { note: "Not girildi." }));
    expect(m.title).toBe("Başvurunun durumu değişti");
    expect(m.body).toContain("Danışmana aktarıldı → Danışman notu bekleniyor");
    expect(m.body).toContain("Not girildi.");
  });
});

describe("alıcılar", () => {
  const ids = (c: StatusChangeContext) => buildNotifications(c).map((n) => n.recipient.id);

  it("her geçişte öğrenci bildirim alır", () => {
    for (const [from, to] of [["DRAFT", "AI_CHECK"], ["NEEDS_FIX", "DRAFT"], ["AI_CHECK", "NEEDS_FIX"], ["IN_INTERNSHIP", "LOGBOOK_PENDING"]] as const) {
      expect(ids(ctx(from, to, { commission: [] }))).toContain("ogrenci");
    }
  });
  it("denetimden geçen başvuru komisyona 'yeni başvuru' olarak düşer", () => {
    const list = buildNotifications(ctx("AI_CHECK", "COMMISSION_REVIEW"));
    expect(list.map((n) => n.recipient.id)).toEqual(["ogrenci", "komisyon1", "komisyon2"]);
    expect(list[1].title).toBe("Yeni başvuru: ogrenci (202213709001)");
    expect(list[1].link).toBe("/komisyon/basvurular/i1");
  });
  it("itirazlı başvuru komisyona itiraz gerekçeleriyle düşer", () => {
    const list = buildNotifications(ctx("NEEDS_FIX", "COMMISSION_REVIEW", {
      objections: [{ item: 19, title: "Kaşe: var, ıslak, resim olarak yapıştırılmamış", reason: "Kaşe ıslak, taramada soluk çıktı." }],
    }));
    expect(list[1].title).toBe("İtirazlı başvuru: ogrenci (202213709001)");
    expect(list[1].body).toContain("• Madde 19, kaşe: Kaşe ıslak, taramada soluk çıktı.");
    expect(list[0].body).toContain("İtiraz ettiğin maddeler: 19.");
  });
  it("aktarımda danışmana da gider", () => {
    const list = buildNotifications(ctx("APPROVED", "TRANSFERRED"));
    expect(list.map((n) => n.recipient.id)).toEqual(["ogrenci", "danisman"]);
    expect(list[1].link).toBe("/danisman");
  });
  it("komisyon yalnızca yeni ve itirazlı başvuruda bildirim alır", () => {
    expect(ids(ctx("DRAFT", "AI_CHECK"))).toEqual(["ogrenci"]);
    expect(ids(ctx("AI_CHECK", "NEEDS_FIX"))).toEqual(["ogrenci"]);
  });
  it("aynı kişi iki kez listelenmez", () => {
    const same = person("ogrenci", "STUDENT");
    expect(ids(ctx("AI_CHECK", "COMMISSION_REVIEW", { commission: [same] }))).toEqual(["ogrenci"]);
  });
  it("chatbot ve SGK olayları", () => {
    const s = person("ogrenci", "STUDENT");
    const sgk = buildNotifications({ type: "SGK_REMINDER", student: s, internship: ctx("DRAFT", "AI_CHECK").internship });
    expect(sgk[0].body).toContain("20.07.2026");
    expect(buildNotifications({ type: "CHAT_UNANSWERED", question: "Defter elle mi yazılır?", commission: [person("k", "COMMISSION")] })[0].title)
      .toBe("Chatbot bir soruyu cevaplayamadı");
    expect(buildNotifications({ type: "CHAT_ANSWERED", question: "Defter?", student: s })[0].title).toBe("Sorduğun soru cevaplandı");
    const unanswered = buildNotifications({ type: "CHAT_UNANSWERED", question: "Defter?", commission: [person("k", "COMMISSION")] })[0];
    expect(unanswered.link).toBe("/komisyon/chatbot");
  });
  it("chatbot cevabı: cevaplandı, doğrulandı, düzeltildi (GR-64, GR-65)", () => {
    const s = person("ogrenci", "STUDENT");
    const build = (result?: "cevaplandi" | "dogrulandi" | "duzeltildi") =>
      buildNotifications({ type: "CHAT_ANSWERED", question: "Defter elle mi?", student: s, result, answer: "Bilgisayarla yazılır." })[0];
    expect(build().title).toBe("Sorduğun soru cevaplandı");
    expect(build("dogrulandi").title).toBe("Chatbot'un cevabı doğrulandı");
    const fixed = build("duzeltildi");
    expect(fixed.title).toBe("Chatbot'un cevabı düzeltildi");
    expect(fixed.body).toBe("Staj komisyonu chatbot'un sorduğun soruya verdiği cevabı inceledi ve düzeltti; doğru cevap aşağıda.\nSoru: \"Defter elle mi?\"\nCevap: Bilgisayarla yazılır.");
    expect(fixed.link).toBe("/ogrenci/sorularim");
  });
});

describe("komisyon olayları (11. adım)", () => {
  it("komisyon reddi yeniden yüklenecek evrakları söyler", () => {
    const m = studentMessage(ctx("COMMISSION_REVIEW", "NEEDS_FIX", { note: "EK-2'de imza yok.", fixDocuments: ["EK-2 İşsizlik Fonu Katkısı Bilgi Formu"] }));
    expect(m.body).toContain("Gerekçe: EK-2'de imza yok.");
    expect(m.body).toContain("Yeniden yüklemen gereken evraklar: EK-2 İşsizlik Fonu Katkısı Bilgi Formu.");
  });
  it("düzeltilen başvuru doğrudan komisyona döner: öğrenci ve komisyon bildirim alır", () => {
    const list = buildNotifications(ctx("DRAFT", "COMMISSION_REVIEW"));
    expect(list.map((n) => n.title)).toEqual(["Düzeltilen başvurun komisyona iletildi", "Düzeltilen başvuru: ogrenci (202213709001)", "Düzeltilen başvuru: ogrenci (202213709001)"]);
  });
  it("SGK kontrolü başlangıç tarihini söyler", () => {
    expect(studentMessage(ctx("SENT_TO_OFFICE", "SGK_CHECK")).body).toContain("20.07.2026 tarihinde başlıyor");
  });
  it("onay ve onay belgesi öğrenciye gider", () => {
    const base = { internship: ctx("DRAFT", "AI_CHECK").internship, student: person("ogrenci", "STUDENT") };
    expect(buildNotifications({ type: "COMMISSION_APPROVED", ...base })[0].title).toBe("Başvurun komisyon tarafından onaylandı");
    expect(buildNotifications({ type: "APPROVAL_LETTER", ...base })[0]).toMatchObject({ title: "Onay belgen hazır", link: "/ogrenci/basvuru" });
  });
});

describe("not girildi (12. adım)", () => {
  it("öğrenciye bildirim gider", () => {
    const n = buildNotifications({ type: "GRADE_ENTERED", internship: ctx("DRAFT", "AI_CHECK").internship, student: person("ogrenci", "STUDENT") });
    expect(n).toHaveLength(1);
    expect(n[0].title).toBe("Danışmanın staj notunu girdi");
  });
  it("sayfa reddi notu ve tam defter yüklemesi", () => {
    const m = studentMessage(ctx("LOGBOOK_REVIEW", "LOGBOOK_PENDING", { note: "Reddedilen sayfalar: 6, 13. İmza yok." }));
    expect(m.body).toContain("Reddedilen sayfalar: 6, 13.");
    expect(m.body).toContain("defterin tamamını");
  });
});

