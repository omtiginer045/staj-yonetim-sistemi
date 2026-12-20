// Defter, sicil fişi, onay ve aktarımın saf kuralları (GR-40…GR-53; rapor 12). Veritabanına dokunmaz; birim testli.
import type { InternshipStatus } from "../generated/prisma/enums.ts";
import type { Cell } from "./xlsx.ts";

/** Defter bu durumlarda yüklenir: bekleniyor ya da incelemede (komisyon karar vermeden düzeltilmiş defter). */
export const LOGBOOK_UPLOAD_STATUSES: InternshipStatus[] = ["LOGBOOK_PENDING", "LOGBOOK_REVIEW"];
/** Sicil fişi elden gelir; defter aşamalarından itibaren onaya kadar yüklenebilir (GR-45). */
export const RECORD_UPLOAD_STATUSES: InternshipStatus[] = ["LOGBOOK_PENDING", "LOGBOOK_REVIEW", "RECORD_PENDING"];
/** Komisyonun defter ekranının göründüğü durumlar. */
export const LOGBOOK_STATUSES: InternshipStatus[] = ["LOGBOOK_PENDING", "LOGBOOK_REVIEW", "RECORD_PENDING", "APPROVED", "TRANSFERRED", "GRADE_PENDING"];

export const MAX_PAGE = 40; // denetim servisinin defter sınırı

/** "3, 5-7 ,12" → [3, 5, 6, 7, 12]; geçersizse hata mesajı. */
export function parsePageList(text: string, maxPage = MAX_PAGE): { pages: number[] } | { problem: string } {
  const pages = new Set<number>();
  const parts = text.split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) return { problem: "Reddedilen sayfaların numaralarını yazın (ör. 3, 7-9)." };
  for (const part of parts) {
    const match = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(part);
    if (!match) return { problem: `"${part}" bir sayfa numarası ya da aralık değil.` };
    const from = Number(match[1]);
    const to = match[2] ? Number(match[2]) : from;
    if (from < 1 || to < from || to > maxPage) return { problem: `"${part}" geçersiz (sayfalar 1–${maxPage}).` };
    for (let n = from; n <= to; n++) pages.add(n);
  }
  return { pages: [...pages].sort((a, b) => a - b) };
}

/** GR-44: video linki geçerli bir http(s) adresi olmalı. Süresi (en az 10 dakika) komisyon tarafından izlenerek denetlenir. */
export function videoUrlProblem(value: string): string | null {
  const text = value.trim();
  if (!text) return "Staj videonuzun bağlantısını yazın.";
  if (text.length > 500) return "Bağlantı çok uzun.";
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "Bağlantı http:// ya da https:// ile başlamalı.";
    if (!url.hostname.includes(".")) return "Geçerli bir bağlantı yazın.";
  } catch {
    return "Geçerli bir bağlantı yazın (ör. https://youtu.be/...).";
  }
  return null;
}

export const MIN_PAGE_REASON = 10;

export function pageRejectProblem(status: InternshipStatus, reason: string): string | null {
  if (status !== "LOGBOOK_REVIEW") return "Yalnızca incelemedeki defterde sayfa reddedilebilir.";
  if (reason.trim().length < MIN_PAGE_REASON) return `Öğrencinin neyi düzelteceğini anlatan en az ${MIN_PAGE_REASON} karakterlik bir gerekçe yazın.`;
  return null;
}

/** GR-50: staj onayı için defter kabul edilmiş, video linki girilmiş ve sicil fişi yüklenmiş olmalı. */
export function approveInternshipProblem(i: { status: InternshipStatus; logbookAcceptedAt: Date | null; videoUrl: string | null; hasRecordSheet: boolean }): string | null {
  if (i.status !== "RECORD_PENDING") return "Staj yalnızca sicil fişi aşamasında onaylanır.";
  if (!i.logbookAcceptedAt) return "Önce defteri kabul edin.";
  if (!i.videoUrl) return "Öğrenci staj videosunun bağlantısını girmemiş.";
  if (!i.hasRecordSheet) return "Önce sicil fişini yükleyin.";
  return null;
}

/** GR-50: toplu aktarım; seçilenlerin hepsi onaylı ve danışmanı seçilmiş olmalı. */
export function transferProblem(selectedIds: string[], found: { id: string; status: InternshipStatus; studentName: string; hasAdvisor: boolean }[]): string | null {
  if (selectedIds.length === 0) return "Aktarmak için en az bir onaylı staj seçin.";
  if (found.length !== new Set(selectedIds).size) return "Seçilen stajlardan bazıları bulunamadı; sayfayı yenileyin.";
  if (found.some((i) => i.status !== "APPROVED")) return "Seçilenlerin hepsi onaylı ve henüz aktarılmamış olmalı; sayfayı yenileyin.";
  const noAdvisor = found.filter((i) => !i.hasAdvisor).map((i) => i.studentName);
  if (noAdvisor.length) return `Danışmanı seçilmemiş öğrenciler aktarılamaz: ${noAdvisor.join(", ")}.`;
  return null;
}

/** Danışmanın "not girildi" işareti (rapor 12, karar 7): yalnızca kendi öğrencisinin aktarılmış stajında, bir kez. */
export function gradeProblem(i: { status: InternshipStatus; gradedAt: Date | null; advisorId: string | null }, advisorId: string): string | null {
  if (i.advisorId !== advisorId) return "Bu staj sizin öğrencinize ait değil.";
  if (i.status !== "TRANSFERRED" && i.status !== "GRADE_PENDING") return "Staj size aktarılmamış.";
  if (i.gradedAt) return "Not zaten girildi olarak işaretlendi.";
  return null;
}

/** GR-53: danışman listesi Excel sütunları. */
export const ADVISOR_COLUMNS: [string, number][] = [
  ["Sıra", 6], ["Öğrenci no", 14], ["Ad soyad", 24], ["Firma", 30], ["Başlangıç", 12], ["Bitiş", 12], ["İş günü", 8], ["Not girildi", 12],
];

export function advisorSheet(rows: { studentNumber: string | null; studentName: string; company: string | null; start: string; end: string; workdays: number | null; graded: boolean }[]): Cell[][] {
  const sorted = [...rows].sort((a, b) => (a.studentNumber ?? "").localeCompare(b.studentNumber ?? ""));
  return [
    ADVISOR_COLUMNS.map(([t]) => t),
    ...sorted.map((r, i) => [i + 1, r.studentNumber, r.studentName, r.company, r.start, r.end, r.workdays, r.graded ? "E" : "H"]),
  ];
}
