// Birim bazında ayarlar (CLAUDE.md "Diğer kurallar"): kodda sabit yazılmaz, komisyon panelden değiştirir.
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import { infoCenterSettings } from "./bilgi-merkezi-verisi.ts";

export function defaultSettings(): Record<string, unknown> {
  return {
    "basvuru.yaz": { start: "06-01", end: "07-15" },
    "basvuru.donem_ici_son_gun": 10,
    "staj.yaz_is_gunu": 20,
    "basvuru.teslim_en_az_gun": 20,
    "staj_burosu.eposta": null, // komisyon ayarlardan girer (GR-24)
    "staj_burosu.yontem": "eposta", // "eposta" (Excel eki) | "indir" (yalnızca Excel indir); GR-24
    "staj.defter_son_teslim": null, // defter ve sicil fişi son günü; kaynaklar çelişiyor, komisyon girer (GR-80)
    "kvkk.metin_surumu": "1",
    "sohbet.kisi_gunluk": 30, // chatbot: kişi başına günlük soru (13. adım; Gemini ücretsiz katmanı)
    "sohbet.birim_gunluk": 500, // chatbot: birimin günlük toplamı (demo biriminde 200)
    ...infoCenterSettings(), // yönerge ve el kitabı adresleri (GR-06)
  };
}

/** reset: false → yalnızca eksik ayarlar yazılır (komisyonun değerleri korunur); true → varsayılana döner (demo). */
export async function seedSettings(prisma: PrismaClient, unitId: string, { reset }: { reset: boolean }): Promise<void> {
  for (const [key, value] of Object.entries(defaultSettings())) {
    await prisma.setting.upsert({
      where: { unitId_key: { unitId, key } },
      update: reset ? { value: value as never } : {},
      create: { unitId, key, value: value as never },
    });
  }
}
