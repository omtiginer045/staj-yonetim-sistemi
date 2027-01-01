// Staj Bilgi Merkezi içeriğini veritabanından okur (yalnızca sunucuda). İçerik birim bazındadır (FO-09).
import { prisma } from "./db.ts";
import { currentVersion, versionText, type VersionInfo } from "./form-surumleri.ts";
import { toVersionInfo } from "./kurallar-veri.ts";
import { MAIN_UNIT } from "./ortam.ts";
import type { CurrentUser } from "./yetki.ts";

export type InfoSettings = {
  summer: { start: string; end: string };
  termLastDay: number;
  workdays: number;
  yonerge: string | null;
  elKitabi: string | null;
  komisyonSayfasi: string | null;
  /** Defter ve sicil fişi için son gün (YYYY-MM-DD). Kaynaklar çeliştiği için komisyon girmedikçe boştur (GR-80). */
  logbookDeadline: string | null;
};

export const INFO_SETTING_KEYS = ["basvuru.yaz", "basvuru.donem_ici_son_gun", "staj.yaz_is_gunu", "kaynak.yonerge", "kaynak.el_kitabi", "kaynak.komisyon_sayfasi", "staj.defter_son_teslim"] as const;

export async function loadInfoSettings(unitId: string): Promise<InfoSettings> {
  const rows = await prisma.setting.findMany({ where: { unitId, key: { in: [...INFO_SETTING_KEYS] } } });
  const get = (key: string) => rows.find((r) => r.key === key)?.value as unknown;
  const summer = get("basvuru.yaz") as { start?: string; end?: string } | undefined;
  return {
    summer: { start: summer?.start ?? "06-01", end: summer?.end ?? "07-15" },
    termLastDay: Number(get("basvuru.donem_ici_son_gun") ?? 10),
    workdays: Number(get("staj.yaz_is_gunu") ?? 20),
    yonerge: (get("kaynak.yonerge") as string | undefined) ?? null,
    elKitabi: (get("kaynak.el_kitabi") as string | undefined) ?? null,
    komisyonSayfasi: (get("kaynak.komisyon_sayfasi") as string | undefined) ?? null,
    logbookDeadline: (get("staj.defter_son_teslim") as string | null | undefined) || null,
  };
}

/** Evrakın gösterilen sürümü ve indirme adresi (GR-81): yürürlükteki son sürümün dosyası varsa o, yoksa evrakın adresi. */
export function documentVersion(doc: { url: string; version: string | null }, versions: VersionInfo[]): { url: string; version: string | null } {
  const current = currentVersion(versions);
  return { url: current?.hasFile ? `/api/sablonlar/${current.id}` : doc.url, version: versionText(versions) ?? doc.version };
}

export async function loadInfoCenter(unitId: string) {
  const [steps, rows, announcements, settings] = await Promise.all([
    prisma.infoStep.findMany({ where: { unitId }, orderBy: { number: "asc" } }),
    prisma.infoDocument.findMany({ where: { unitId }, orderBy: { sortOrder: "asc" }, include: { versions: true } }),
    prisma.announcement.findMany({ where: { unitId, isPublished: true }, orderBy: { createdAt: "desc" } }),
    loadInfoSettings(unitId),
  ]);
  const documents = rows.map(({ versions, ...d }) => ({ ...d, ...documentVersion(d, versions.map(toVersionInfo)) }));
  return { steps, documents, announcements, settings };
}

/** Girişsiz ziyaretçi ana birimin (BIL) içeriğini, giriş yapmış kullanıcı kendi biriminin içeriğini görür. */
export async function viewerUnitId(user: CurrentUser | null): Promise<string | null> {
  if (user) return user.unitId;
  const unit = await prisma.unit.findUnique({ where: { shortName: MAIN_UNIT }, select: { id: true } });
  return unit?.id ?? null;
}
