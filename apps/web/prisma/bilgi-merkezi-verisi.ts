// Staj Bilgi Merkezi'nin ilk verisi (8. adım). İçerik depo kökündeki data/bilgi_merkezi.json dosyasındadır.
// Birimde adım varsa hiçbir şeye dokunmaz: komisyonun panelden yaptığı düzenlemeler seed ile ezilmez.
import { readFileSync } from "node:fs";
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import type { InternshipKind, InternshipStatus } from "../src/generated/prisma/enums.ts";

type InfoCenterJson = {
  steps: {
    number: number;
    tag: string;
    title: string;
    description: string;
    actions: string[];
    warnings: string[];
    statuses: InternshipStatus[];
  }[];
  documents: {
    shortName: string;
    title: string;
    formCode: string | null;
    version: string | null;
    url: string;
    kinds: InternshipKind[];
    paidOnly: boolean;
  }[];
  announcements: { title: string; body: string }[];
  resources: { yonerge: string; el_kitabi: string; komisyon_sayfasi: string };
};

export function readInfoCenter(): InfoCenterJson {
  return JSON.parse(readFileSync(new URL("../../../data/bilgi_merkezi.json", import.meta.url), "utf8")) as InfoCenterJson;
}

/** Ayarlar tablosuna yazılan kaynak adresleri (yönerge ve el kitabı, GR-06; komisyonun sayfası, GR-09). */
export function infoCenterSettings(): Record<string, string> {
  const { resources } = readInfoCenter();
  return { "kaynak.yonerge": resources.yonerge, "kaynak.el_kitabi": resources.el_kitabi, "kaynak.komisyon_sayfasi": resources.komisyon_sayfasi };
}

export async function seedInfoCenter(prisma: PrismaClient, unitId: string): Promise<{ steps: number; documents: number }> {
  if ((await prisma.infoStep.count({ where: { unitId } })) > 0) return { steps: 0, documents: 0 };
  const data = readInfoCenter();
  await prisma.$transaction([
    prisma.infoStep.createMany({ data: data.steps.map((step) => ({ unitId, ...step })) }),
    prisma.infoDocument.createMany({ data: data.documents.map((doc, index) => ({ unitId, sortOrder: index + 1, ...doc })) }),
    prisma.announcement.createMany({ data: data.announcements.map((a) => ({ unitId, ...a })) }),
  ]);
  return { steps: data.steps.length, documents: data.documents.length };
}
