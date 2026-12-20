// Komisyon ayarlarının okunması (GR-24). Ayarlar birim bazında settings tablosundadır (CLAUDE.md "Diğer kurallar").
import { prisma } from "./db.ts";
import type { DispatchMethod } from "./komisyon.ts";

export type OfficeSettings = { email: string | null; method: DispatchMethod };

export const OFFICE_SETTING_KEYS = { email: "staj_burosu.eposta", method: "staj_burosu.yontem" } as const;

export async function loadOfficeSettings(unitId: string): Promise<OfficeSettings> {
  const rows = await prisma.setting.findMany({ where: { unitId, key: { in: Object.values(OFFICE_SETTING_KEYS) } } });
  const get = (key: string) => rows.find((r) => r.key === key)?.value;
  const email = get(OFFICE_SETTING_KEYS.email);
  return {
    email: typeof email === "string" && email ? email : null,
    method: get(OFFICE_SETTING_KEYS.method) === "indir" ? "indir" : "eposta",
  };
}
