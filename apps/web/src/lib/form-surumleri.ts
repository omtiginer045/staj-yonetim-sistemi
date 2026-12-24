// GR-81: evrak şablonlarının sürümleri. Saf ve testli. EK-1 sürümü başlık kutusunun beş değerini de taşır; bunlar
// denetim isteğiyle servise gider ve madde 25 yalnızca yürürlükteki sürümleri kabul eder.
import { formatIso } from "./is-gunu.ts";

/** Madde 25'in kural seti olan tek form (services/denetim, denetim/kurallar/form_surumleri.py). */
export const HEADER_FORM = "EK-1";

export type FormHeader = { documentNo: string; firstIssue: string; revisionDate: string | null; revisionNo: string; pageNo: string };
export type VersionData = { label: string; publishedOn: string | null; header: FormHeader | null };
export type VersionInfo = VersionData & { id: string; isActive: boolean; hasFile: boolean };

/** İlk veri ve demo sıfırlama: docs/denetim_kurallari.md, madde 25. */
export const DEFAULT_FORM_VERSIONS: Record<string, VersionData[]> = {
  "EK-1": [
    { label: "Rev. 00", publishedOn: "2025-03-19", header: { documentNo: "KDYS.FR.0296", firstIssue: "2025-03-19", revisionDate: null, revisionNo: "00", pageNo: "1/1" } },
    { label: "Rev. 01", publishedOn: "2026-07-08", header: { documentNo: "KDYS.FR.0296", firstIssue: "2025-03-19", revisionDate: "2026-07-08", revisionNo: "01", pageNo: "1/1" } },
  ],
  "EK-1A": [{ label: "Rev. 00", publishedOn: "2025-03-19", header: null }],
};

type Ordered = { label: string; publishedOn: string | null; isActive: boolean };

/** Yeniden eskiye. */
export function sortVersions<T extends Ordered>(versions: T[]): T[] {
  return [...versions].sort((a, b) => (b.publishedOn ?? "").localeCompare(a.publishedOn ?? "") || b.label.localeCompare(a.label, "tr", { numeric: true }));
}

/** Bilgi Merkezi'nde indirilen sürüm. */
export function currentVersion<T extends Ordered>(versions: T[]): T | undefined {
  return sortVersions(versions).find((v) => v.isActive);
}

export function versionText(versions: Ordered[]): string | null {
  const [current, ...older] = sortVersions(versions).filter((v) => v.isActive);
  if (!current) return null;
  const main = current.publishedOn ? `${current.label} (${formatIso(current.publishedOn)})` : current.label;
  return older.length ? `${main}; ${older.map((v) => v.label).join(", ")} da geçerli` : main;
}

export function deactivateProblem(shortName: string, id: string, versions: { id: string; isActive: boolean }[]): string | null {
  if (shortName !== HEADER_FORM || versions.some((v) => v.id !== id && v.isActive)) return null;
  return "EK-1'in en az bir sürümü yürürlükte olmalı; önce başka bir sürümü yürürlüğe al.";
}

/** Denetim isteğindeki form_surumleri. Yürürlükte sürüm yoksa gönderilmez. */
export function headerPayload(versions: { header: FormHeader | null; isActive: boolean }[]) {
  const withHeader = versions.filter((v): v is { header: FormHeader; isActive: boolean } => v.header !== null);
  if (!withHeader.some((v) => v.isActive)) return undefined;
  return withHeader.map(({ header: h, isActive }) => ({
    dokuman_no: h.documentNo, ilk_yayin: formatIso(h.firstIssue), revizyon_tarihi: h.revisionDate ? formatIso(h.revisionDate) : null,
    revizyon_no: h.revisionNo, sayfa_no: h.pageNo, yururlukte: isActive,
  }));
}

function isDay(value: string): boolean {
  const time = Date.parse(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export const VERSION_FIELDS = ["label", "publishedOn", "documentNo", "firstIssue", "revisionDate", "revisionNo", "pageNo"] as const;
export type VersionInput = Record<(typeof VERSION_FIELDS)[number], string>;

export function parseVersion(shortName: string, raw: VersionInput, existing: { label: string }[]): { ok: true; version: VersionData } | { ok: false; errors: Record<string, string> } {
  const input = Object.fromEntries(VERSION_FIELDS.map((f) => [f, (raw[f] ?? "").trim()])) as VersionInput;
  const errors: Record<string, string> = {};
  const isHeaderForm = shortName === HEADER_FORM;
  const label = isHeaderForm ? `Rev. ${input.revisionNo}` : input.label;
  const labelField = isHeaderForm ? "revisionNo" : "label";
  if (!label || (isHeaderForm && !/^\d{1,3}$/.test(input.revisionNo))) errors[labelField] = isHeaderForm ? "Formda yazan revizyon numarasını yaz, ör. 02." : "Sürümün adını yaz, ör. Rev. 01.";
  else if (label.length > 40) errors[labelField] = "En çok 40 karakter olabilir.";
  else if (existing.some((v) => v.label === label)) errors[labelField] = `${label} zaten var.`;
  if (input.publishedOn && !isDay(input.publishedOn)) errors.publishedOn = "Geçerli bir tarih gir.";
  if (isHeaderForm) {
    if (!input.documentNo) errors.documentNo = "Formda yazan doküman numarasını yaz.";
    if (!isDay(input.firstIssue)) errors.firstIssue = "Geçerli bir tarih gir.";
    if (!/^\d+\/\d+$/.test(input.pageNo)) errors.pageNo = "1/1 biçiminde yaz.";
    if (input.revisionDate && !isDay(input.revisionDate)) errors.revisionDate = "Geçerli bir tarih gir ya da boş bırak.";
    else if (input.revisionDate && !errors.firstIssue && input.revisionDate < input.firstIssue) errors.revisionDate = "Revizyon ilk yayından önce olamaz.";
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  const header = isHeaderForm
    ? { documentNo: input.documentNo, firstIssue: input.firstIssue, revisionDate: input.revisionDate || null, revisionNo: input.revisionNo, pageNo: input.pageNo }
    : null;
  return { ok: true, version: { label, publishedOn: header ? header.revisionDate ?? header.firstIssue : input.publishedOn || null, header } };
}

const OFFICE = "application/vnd.openxmlformats-officedocument";
/** Yüklenebilir şablon türleri; uzantı ile içeriğin ilk baytları birlikte tutmalı. */
export function fileKind(bytes: Uint8Array, name: string): { extension: string; contentType: string } | null {
  const head = String.fromCharCode(...bytes.subarray(0, 5));
  const extension = name.toLowerCase().split(".").pop();
  if (extension === "pdf" && head === "%PDF-") return { extension, contentType: "application/pdf" };
  if (!head.startsWith("PK\u0003\u0004")) return null;
  if (extension === "docx") return { extension, contentType: `${OFFICE}.wordprocessingml.document` };
  if (extension === "xlsx") return { extension, contentType: `${OFFICE}.spreadsheetml.sheet` };
  return null;
}
