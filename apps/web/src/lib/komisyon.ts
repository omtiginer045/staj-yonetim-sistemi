// Komisyonun saf karar mantığı (GR-20…GR-25). Veritabanına dokunmaz; birim testli.
import type { InternshipStatus } from "../generated/prisma/enums.ts";
import type { DocumentKind } from "./basvuru.ts";
import { formatDay } from "./bildirim/sablonlar.ts";
import type { Cell } from "./xlsx.ts";

// ── Liste filtreleri (GR-20) ─────────────────────────────────────────────────

export const REVIEW_FILTERS = {
  bekleyen: "Onay bekleyen",
  onayli: "Onaylı, büroya gönderilmedi",
  itirazli: "İtirazlı",
  komisyonda: "Komisyon incelemesinde",
  denetimde: "Yapay zekâ kontrolünde",
  duzeltme: "Düzeltme bekleniyor",
  gonderildi: "Büroya gönderildi ve sonrası",
  buro: "Staj bürosuna gönderildi",
  sgk: "SGK kontrolü",
  stajda: "Stajda",
  "defter-bekleniyor": "Defter ve video bekleniyor",
  defter: "Defter incelemede",
  sicil: "Sicil fişi bekleniyor",
  aktarilacak: "Onaylı staj, danışmana aktarılacak",
  aktarildi: "Danışmana aktarıldı",
  hepsi: "Hepsi",
} as const;
export type ReviewFilter = keyof typeof REVIEW_FILTERS;

export type ListQuery = {
  filter: ReviewFilter;
  kind: "SUMMER" | "TERM" | null;
  from: string | null; // başlangıç tarihi aralığı, YYYY-MM-DD
  to: string | null;
  search: string;
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** URL arama parametrelerinden liste sorgusu; geçersiz değerler yok sayılır. */
export function parseListQuery(params: Record<string, string | string[] | undefined>): ListQuery {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const filter = one("durum") as ReviewFilter;
  const kind = one("tur");
  return {
    filter: filter in REVIEW_FILTERS ? filter : "bekleyen",
    kind: kind === "SUMMER" || kind === "TERM" ? kind : null,
    from: ISO.test(one("baslangic")) ? one("baslangic") : null,
    to: ISO.test(one("bitis")) ? one("bitis") : null,
    search: one("ara").slice(0, 80),
  };
}

const AFTER_OFFICE: InternshipStatus[] = [
  "SENT_TO_OFFICE", "SGK_CHECK", "IN_INTERNSHIP", "LOGBOOK_PENDING", "LOGBOOK_REVIEW", "RECORD_PENDING", "APPROVED", "TRANSFERRED", "GRADE_PENDING",
];

/** Filtrenin veritabanı koşulu (Prisma where parçası; saf nesne). Taslaklar komisyona gösterilmez. */
export function filterCondition(filter: ReviewFilter) {
  switch (filter) {
    case "bekleyen":
      return { status: "COMMISSION_REVIEW" as const, approvedAt: null };
    case "onayli":
      return { status: "COMMISSION_REVIEW" as const, approvedAt: { not: null } };
    case "itirazli":
      return { status: "COMMISSION_REVIEW" as const, hasObjection: true };
    case "komisyonda":
      return { status: "COMMISSION_REVIEW" as const };
    case "denetimde":
      return { status: "AI_CHECK" as const };
    case "duzeltme":
      return { status: "NEEDS_FIX" as const };
    case "buro":
      return { status: "SENT_TO_OFFICE" as const };
    case "sgk":
      return { status: "SGK_CHECK" as const };
    case "stajda":
      return { status: "IN_INTERNSHIP" as const };
    case "defter-bekleniyor":
      return { status: "LOGBOOK_PENDING" as const };
    case "gonderildi":
      return { status: { in: AFTER_OFFICE } };
    case "defter":
      return { status: "LOGBOOK_REVIEW" as const };
    case "sicil":
      return { status: "RECORD_PENDING" as const };
    case "aktarilacak":
      return { status: "APPROVED" as const };
    case "aktarildi":
      return { status: { in: ["TRANSFERRED", "GRADE_PENDING"] as InternshipStatus[] } };
    case "hepsi":
      return { status: { not: "DRAFT" as const } };
  }
}

// ── Komisyon paneli ──────────────────────────────────────────────────────────

/** decide: komisyonun kararı bekleniyor; act: toplu işlem bekliyor; fix: öğrencide; done: bitti; idle: kendiliğinden ilerler ya da boş. */
export type StageTone = "decide" | "act" | "fix" | "done" | "idle";
export type PipelineStage = { filter: ReviewFilter; label: string; count: number; tone: StageTone };

/** Bütün stajların aşamalara dağılımı, yol sırasıyla (taslaklar gösterilmez). GRADE_PENDING kullanılmaz ama eski
 * kayıtlar aktarılmışlara sayılır. */
export function pipelineStages(counts: Partial<Record<InternshipStatus, number>>, extra: { approved: number }): PipelineStage[] {
  const n = (status: InternshipStatus) => counts[status] ?? 0;
  const rows: [ReviewFilter, string, number, StageTone][] = [
    ["denetimde", "Yapay zekâda", n("AI_CHECK"), "idle"],
    ["duzeltme", "Düzeltmede", n("NEEDS_FIX"), "fix"],
    ["bekleyen", "Onay bekleyen", n("COMMISSION_REVIEW") - extra.approved, "decide"],
    ["onayli", "Büroya gidecek", extra.approved, "act"],
    ["buro", "Büroda", n("SENT_TO_OFFICE"), "idle"],
    ["sgk", "SGK", n("SGK_CHECK"), "idle"],
    ["stajda", "Stajda", n("IN_INTERNSHIP"), "idle"],
    ["defter-bekleniyor", "Defter bekleyen", n("LOGBOOK_PENDING"), "idle"],
    ["defter", "Defter kontrolü", n("LOGBOOK_REVIEW"), "decide"],
    ["sicil", "Sicil fişi", n("RECORD_PENDING"), "act"],
    ["aktarilacak", "Aktarılacak", n("APPROVED"), "act"],
    ["aktarildi", "Danışmanda", n("TRANSFERRED") + n("GRADE_PENDING"), "done"],
  ];
  return rows.map(([filter, label, count, tone]) => ({ filter, label, count, tone: count > 0 ? tone : "idle" }));
}

/** Karar bekleyenler listesinde yapay zekâ sonucunun özeti. */
export function decisionBadge(i: {
  status: InternshipStatus;
  hasObjection: boolean;
  check: { rulesetDefined: boolean; passed: number; wrong: number } | null;
  logbook: { problems: number } | null;
}): { text: string; tone: "ok" | "wait" | "fix" } {
  const missing = { text: "Denetim sonucu yok", tone: "wait" } as const;
  if (i.status === "LOGBOOK_REVIEW") {
    if (!i.logbook) return missing;
    return i.logbook.problems ? { text: `${i.logbook.problems} kontrolde sorun`, tone: "fix" } : { text: "Kontroller tamam", tone: "ok" };
  }
  if (!i.check) return missing;
  if (!i.check.rulesetDefined) return { text: "Elle incelenecek", tone: "wait" };
  if (i.check.wrong) return { text: `${i.hasObjection ? "İtirazlı, " : ""}${i.check.wrong} madde${i.hasObjection ? "" : " yanlış"}`, tone: "fix" };
  return { text: `${i.check.passed} madde doğru`, tone: "ok" };
}

// ── Onay ve ret (GR-22) ──────────────────────────────────────────────────────

export const MIN_REJECT_REASON = 10;

export function approveProblem(internship: { status: InternshipStatus; approvedAt: Date | null }): string | null {
  if (internship.status !== "COMMISSION_REVIEW") return "Yalnızca komisyon incelemesindeki başvuru onaylanabilir.";
  if (internship.approvedAt) return "Başvuru zaten onaylı.";
  return null;
}

/** Ret: gerekçe zorunlu; yeniden yüklenecek en az bir evrak seçilir ve bu stajın istenen evraklarından olmalıdır. */
export function rejectProblem(
  internship: { status: InternshipStatus },
  reason: string,
  fixDocuments: string[],
  required: DocumentKind[],
): string | null {
  if (internship.status !== "COMMISSION_REVIEW") return "Yalnızca komisyon incelemesindeki başvuru reddedilebilir.";
  if (reason.trim().length < MIN_REJECT_REASON) return `Öğrencinin ne düzelteceğini anlatan en az ${MIN_REJECT_REASON} karakterlik bir gerekçe yaz.`;
  if (fixDocuments.length === 0) return "Öğrencinin yeniden yükleyeceği en az bir evrak seç.";
  if (fixDocuments.some((k) => !(required as string[]).includes(k))) return "Seçilen evrak bu staj için istenmiyor.";
  return null;
}

// ── Staj bürosuna gönderim (GR-23, GR-24) ────────────────────────────────────

export type DispatchMethod = "eposta" | "indir";
export const DISPATCH_METHODS: Record<DispatchMethod, string> = {
  eposta: "E-posta (Excel eki)",
  indir: "Yalnızca Excel indir (e-posta gönderilmez)",
};

export const MAX_DISPATCH = 200;

/** Seçilen başvurular gönderilebilir mi: hepsi bu birimde, onaylı ve henüz gönderilmemiş olmalı. */
export function dispatchProblem(
  selectedIds: string[],
  found: { id: string; status: InternshipStatus; approvedAt: Date | null }[],
  settings: { method: DispatchMethod; email: string | null },
): string | null {
  if (selectedIds.length === 0) return "Göndermek için en az bir onaylı başvuru seç.";
  if (selectedIds.length > MAX_DISPATCH) return `Tek gönderimde en çok ${MAX_DISPATCH} başvuru seçilebilir.`;
  if (found.length !== new Set(selectedIds).size) return "Seçilen başvurulardan bazıları bulunamadı; sayfayı yenile.";
  if (found.some((i) => i.status !== "COMMISSION_REVIEW" || !i.approvedAt)) {
    return "Seçilenlerin hepsi onaylı ve henüz gönderilmemiş olmalı; sayfayı yenile.";
  }
  if (settings.method === "eposta" && !settings.email) return "Staj bürosunun e-posta adresi ayarlanmamış (Ayarlar).";
  return null;
}

export type OfficeRow = {
  studentNumber: string | null;
  studentName: string;
  studentEmail: string;
  kind: "SUMMER" | "TERM";
  abroad: boolean;
  paid: boolean;
  companyName: string | null;
  companyCity: string | null;
  companyPhone: string | null;
  companyEmail: string | null;
  engineerName: string | null;
  engineerTitle: string | null;
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null;
  workdays: number | null;
  saturdayWork: boolean;
  approvedAt: Date | null;
};

/** Excel sütunları (rapor 11, karar 4). TC kimlik numarası toplanmaz (KVKK: veri en aza indirme). */
export const OFFICE_COLUMNS: [string, number][] = [
  ["Sıra", 6], ["Öğrenci no", 14], ["Ad soyad", 24], ["Öğrenci e-postası", 30], ["Staj türü", 12], ["Yurt içi / dışı", 12],
  ["Ücretli", 8], ["Firma", 30], ["Firma şehri", 14], ["Firma telefonu", 16], ["Firma e-postası", 26], ["Sorumlu mühendis", 22],
  ["Unvanı", 20], ["Başlangıç", 12], ["Bitiş", 12], ["İş günü", 8], ["Cumartesi", 10], ["Komisyon onay tarihi", 18],
];

const yesNo = (value: boolean) => (value ? "E" : "H");

/** Onay anı Türkiye saatine göre gün (GG.AA.YYYY). */
export function dayInTurkey(value: Date): string {
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(value);
  return formatDay(iso);
}

/** Excel satırları: başlık + öğrenci numarasına göre sıralı başvurular. */
export function officeSheet(rows: OfficeRow[]): Cell[][] {
  const sorted = [...rows].sort((a, b) => (a.studentNumber ?? "").localeCompare(b.studentNumber ?? "") || a.studentName.localeCompare(b.studentName, "tr"));
  return [
    OFFICE_COLUMNS.map(([title]) => title),
    ...sorted.map((r, i) => [
      i + 1, r.studentNumber, r.studentName, r.studentEmail, r.kind === "SUMMER" ? "Yaz" : "Dönem içi", r.abroad ? "Yurt dışı" : "Yurt içi",
      yesNo(r.paid), r.companyName, r.companyCity, r.companyPhone, r.companyEmail, r.engineerName, r.engineerTitle,
      formatDay(r.startDate), formatDay(r.endDate), r.workdays, yesNo(r.saturdayWork), r.approvedAt ? dayInTurkey(r.approvedAt) : null,
    ]),
  ];
}

/** "staj-burosu-2026-12-20-12-ogrenci.xlsx" */
export function dispatchFileName(todayIso: string, count: number): string {
  return `staj-burosu-${todayIso}-${count}-ogrenci.xlsx`;
}

export function dispatchMail(to: string, unitName: string, count: number, todayIso: string) {
  return {
    to,
    subject: `Staj komisyonu: onaylı staj listesi (${count} öğrenci, ${formatDay(todayIso)})`,
    text:
      `Merhaba,\n\n${unitName} staj komisyonunun onayladığı ${count} öğrencinin staj bilgileri ekteki Excel dosyasındadır. ` +
      "Sigorta (SGK 4A işe giriş) işlemleri için bilginize sunarız.\n\nStaj Yönetim Sistemi (otomatik e-posta)\n",
  };
}
