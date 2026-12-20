// Başvurunun saf karar mantığı (GR-10…GR-18). Veritabanına dokunmaz; birim testli.
import { periodText } from "./bilgi-merkezi.ts";
import { formatIso } from "./is-gunu.ts";

export type InternshipKind = "SUMMER" | "TERM";

/** Yüklenen PDF'in en büyük boyutu: Vercel'in istek gövdesi sınırı 4,5 MB. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export type DocumentKind = "EK1" | "EK1A" | "EK2" | "EK3";

export const DOCUMENT_NAMES: Record<DocumentKind, string> = {
  EK1: "EK-1 Zorunlu Yaz Stajı Kabul Formu",
  EK1A: "EK-1A Dönem İçi Zorunlu Staj Kabul Formu",
  EK2: "EK-2 İşsizlik Fonu Katkısı Bilgi Formu",
  EK3: "EK-3 İşsizlik Fonu Katkısı Başvuru Evrakı",
};

/** Yapay zekâyla denetlenen ana form: yaz stajında EK-1, dönem içinde EK-1A. */
export function mainFormKind(kind: InternshipKind): DocumentKind {
  return kind === "SUMMER" ? "EK1" : "EK1A";
}

/** GR-13: ücretsiz stajda ana form; ücretli stajda ek olarak EK-2 ve EK-3. */
export function requiredDocuments(kind: InternshipKind, paid: boolean): DocumentKind[] {
  return paid ? [mainFormKind(kind), "EK2", "EK3"] : [mainFormKind(kind)];
}

export function missingDocuments(required: DocumentKind[], uploaded: string[]): DocumentKind[] {
  return required.filter((kind) => !uploaded.includes(kind));
}

/** GR-10: başvuru dönemi açık mı (bugün Türkiye saatine göre YYYY-MM-DD). */
export function applicationWindow(
  settings: { summer: { start: string; end: string }; termLastDay: number },
  kind: InternshipKind,
  todayIso: string,
): { open: boolean; text: string } {
  if (kind === "SUMMER") {
    const monthDay = todayIso.slice(5);
    const open = settings.summer.start <= monthDay && monthDay <= settings.summer.end;
    return { open, text: `Yaz stajı başvuruları ${periodText(settings.summer)} arasında yapılır.` };
  }
  const open = Number(todayIso.slice(8)) <= settings.termLastDay;
  return { open, text: `Dönem içi staj başvuruları her ayın ${settings.termLastDay}. gününe kadar (dahil) yapılır.` };
}

/** Tamamlanmış stajlar: yeni başvuru açılabilir. Diğer her durum açık bir başvurudur. */
export const DONE_STATUSES = ["APPROVED", "TRANSFERRED", "GRADE_PENDING"];

export function hasActiveApplication(statuses: string[]): boolean {
  return statuses.some((status) => !DONE_STATUSES.includes(status));
}

/** Gönderilmiş başvuruda tür ve ücret kilitlidir: değişirse istenen evraklar değişir, ama düzeltmede
 * yalnızca ana form yüklenebilir (GR-17). */
export function lockedFieldsProblem(
  internship: { submittedAt: Date | null; kind: string; paid: boolean },
  data: { kind: string; paid: boolean },
): string | null {
  if (!internship.submittedAt) return null;
  if (internship.kind !== data.kind) return "Gönderilmiş bir başvurunun staj türü değiştirilemez.";
  if (internship.paid !== data.paid) return "Gönderilmiş bir başvurunun ücret bilgisi değiştirilemez.";
  return null;
}

/** Düzeltmede (GR-17) denetlenmiş belge yeniden gönderilmez: önce düzeltilmiş belge yüklenmeli. Denetimi
 * sonuçlanmamış (yalnızca hata almış) bir deneme yeniden gönderilebilir. */
export function resubmissionProblem(submittedAt: Date | null, mainDoc: { checked: boolean }): string | null {
  if (submittedAt && mainDoc.checked) return "Bu belge zaten denetlendi. Düzeltilmiş yeni belgeyi yükleyip öyle gönderin.";
  return null;
}

/**
 * GR-17: düzeltmede hangi evrak yeniden yüklenebilir. Yapay zekâ reddinde yalnızca ana form; komisyon reddinde
 * komisyonun seçtiği evraklar (rapor 11, karar 2). İlk gönderimden önce bütün istenen evraklar.
 */
export function reuploadableDocuments(
  internship: { submittedAt: Date | null; rejectedAt: Date | null; fixDocuments: string[]; kind: InternshipKind; paid: boolean },
): DocumentKind[] {
  const required = requiredDocuments(internship.kind, internship.paid);
  if (!internship.submittedAt) return required;
  if (internship.rejectedAt) return required.filter((k) => internship.fixDocuments.includes(k));
  return [mainFormKind(internship.kind)];
}

/**
 * Taslak yeniden gönderilince nereye gider:
 * - ilk gönderim ya da yapay zekâ reddi: yapay zekâ denetimi (ana form denetlenmemiş olmalı);
 * - komisyon reddi: seçilen evrakların hepsi retten sonra yeniden yüklenmiş olmalı. Ana form yeniden yüklendiyse
 *   denetim tekrar çalışır; yüklenmediyse başvuru doğrudan komisyona döner (gereksiz model isteği gitmez).
 */
export function resubmitRoute(
  internship: { submittedAt: Date | null; rejectedAt: Date | null; fixDocuments: string[]; kind: InternshipKind },
  latest: { kind: string; createdAt: Date; checked: boolean }[],
): { route: "AI_CHECK" | "COMMISSION_REVIEW" } | { problem: string } {
  const main = mainFormKind(internship.kind);
  const mainDoc = latest.find((d) => d.kind === main);
  if (internship.rejectedAt) {
    const rejectedAt = internship.rejectedAt;
    const missing = internship.fixDocuments.filter((k) => {
      const doc = latest.find((d) => d.kind === k);
      return !doc || doc.createdAt <= rejectedAt;
    });
    if (missing.length) {
      return { problem: `Komisyonun istediği evrakları yeniden yükleyin: ${missing.map((k) => DOCUMENT_NAMES[k as DocumentKind] ?? k).join(", ")}.` };
    }
    return { route: internship.fixDocuments.includes(main) ? "AI_CHECK" : "COMMISSION_REVIEW" };
  }
  const problem = resubmissionProblem(internship.submittedAt, { checked: Boolean(mainDoc?.checked) });
  return problem ? { problem } : { route: "AI_CHECK" };
}

/** GR-15: tek bir yanlış madde başvuruyu düzeltmeye döndürür. EK-1A için kural seti yok: komisyon elle inceler. */
export function statusAfterCheck(result: { rulesetDefined: boolean; items: { passed: boolean }[] }): "COMMISSION_REVIEW" | "NEEDS_FIX" {
  if (!result.rulesetDefined) return "COMMISSION_REVIEW";
  return result.items.every((item) => item.passed) ? "COMMISSION_REVIEW" : "NEEDS_FIX";
}

export const MIN_OBJECTION_LENGTH = 10;

/** GR-16: "yine de gönder" için yanlış bulunan her maddeye gerekçe yazılmalı. */
export function objectionProblem(wrongItems: number[], reasons: Record<number, string>): string | null {
  if (wrongItems.length === 0) return "İtiraz edilecek yanlış madde yok.";
  for (const item of wrongItems) {
    if ((reasons[item] ?? "").trim().length < MIN_OBJECTION_LENGTH) {
      return `Madde ${item} için en az ${MIN_OBJECTION_LENGTH} karakterlik bir itiraz gerekçesi yazın.`;
    }
  }
  return null;
}

export type ReadFields = {
  ogrenci_no: string | null;
  ad_soyad: string | null;
  firma: string | null;
  baslangic: string | null;
  bitis: string | null;
};

const normalize = (value: string) => value.toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();

/**
 * GR-18 ("iyi olur"): formdaki bilgilerle modelin belgeden okuduğu değerler. Kural belgesinde bu karşılaştırma
 * olmadığı için başvuruyu reddetmez; yalnızca uyarıdır. Modelin okuyamadığı alan karşılaştırılmaz.
 */
export function formMismatches(
  form: { studentNumber: string | null; studentName: string; companyName: string | null; startDate: string | null; endDate: string | null },
  read: ReadFields,
): string[] {
  const checks: [string, string | null, string | null, (v: string) => string][] = [
    ["öğrenci numarası", form.studentNumber, read.ogrenci_no, (v) => v],
    ["ad soyad", form.studentName, read.ad_soyad, (v) => v],
    ["firma adı", form.companyName, read.firma, (v) => v],
    ["başlangıç tarihi", form.startDate, read.baslangic, formatIso],
    ["bitiş tarihi", form.endDate, read.bitis, formatIso],
  ];
  const warnings: string[] = [];
  for (const [label, mine, theirs, show] of checks) {
    if (!mine || !theirs) continue;
    if (normalize(mine) !== normalize(theirs)) {
      warnings.push(`Formdaki ${label} (${show(mine)}) belgedekiyle (${show(theirs)}) aynı değil.`);
    }
  }
  return warnings;
}

// ── Demo: örnek belgeden form doldurma ───────────────────────────────────────

const MONTHS: Record<string, number> = {
  ocak: 1, şubat: 2, mart: 3, nisan: 4, mayıs: 5, haziran: 6, temmuz: 7, ağustos: 8, eylül: 9, ekim: 10, kasım: 11, aralık: 12,
};

/** Formda yazan tarih (gün.ay.yıl; ayraç . / -; iki haneli yıl; ay yazıyla) → YYYY-MM-DD, geçersizse null. */
export function parseTrDate(text: string | null | undefined): string | null {
  const value = (text ?? "").trim();
  let match = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/.exec(value);
  let day: number, month: number, year: number;
  if (match) {
    [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else {
    match = /^(\d{1,2})\s+(\p{L}+)\s+(\d{2}|\d{4})$/u.exec(value);
    if (!match) return null;
    const named = MONTHS[match[2].toLocaleLowerCase("tr-TR")];
    if (!named) return null;
    [day, month, year] = [Number(match[1]), named, Number(match[3])];
  }
  if (year < 100) year += 2000;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

const yes = (value: unknown) => typeof value === "string" && ["e", "evet"].includes(value.trim().toLocaleLowerCase("tr-TR"));
const str = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** Demo örneğinin alanlar.json kaydından başvuru formunun başlangıç değerleri (öğrenci sonra düzeltebilir). */
export function prefillFromSample(fields: Record<string, unknown>) {
  const phones = Array.isArray(fields.company_phones) ? fields.company_phones : [];
  return {
    companyName: str(fields.company_name),
    companyPhone: str(phones[0]),
    companyEmail: str(fields.company_email),
    startDate: parseTrDate(str(fields.start_date)),
    endDate: parseTrDate(str(fields.end_date)),
    saturdayWork: yes(fields.saturday_work),
    abroad: yes(fields.abroad),
    engineerName: str(fields.authority_name),
    engineerTitle: str(fields.authority_title),
  };
}
