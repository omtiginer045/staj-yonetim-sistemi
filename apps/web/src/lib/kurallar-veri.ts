// Birimin yürürlükteki kural seti ve form sürümleri (GR-81, GR-82). Denetim, ekranlar, seed ve demo sıfırlama kullanır.
import type { Prisma, PrismaClient } from "../generated/prisma/client.ts";
import { prisma } from "./db.ts";
import { deleteFiles } from "./depolama.ts";
import { DEFAULT_FORM_VERSIONS, type FormHeader, type VersionInfo } from "./form-surumleri.ts";
import { DEFAULT_CHECK_ITEMS } from "./kural-seti.ts";

type VersionRow = { id: string; label: string; publishedOn: Date | null; isActive: boolean; header: unknown; storageKey: string | null };

export const toVersionInfo = (v: VersionRow): VersionInfo => ({
  id: v.id, label: v.label, publishedOn: v.publishedOn?.toISOString().slice(0, 10) ?? null, isActive: v.isActive,
  header: (v.header as FormHeader | null) ?? null, hasFile: v.storageKey !== null,
});

export async function loadRuleset(unitId: string) {
  const unit = await prisma.unit.findUniqueOrThrow({ where: { id: unitId }, select: { rulesetVersion: true } });
  const items = await prisma.checkItem.findMany({ where: { unitId, rulesetVersion: unit.rulesetVersion }, orderBy: { number: "asc" } });
  return { version: unit.rulesetVersion, items };
}

export async function loadFormVersions(unitId: string, shortName: string): Promise<VersionInfo[]> {
  const rows = await prisma.formVersion.findMany({ where: { document: { unitId, shortName } }, orderBy: { label: "asc" } });
  return rows.map(toVersionInfo);
}

/** İlk kural seti (sürüm 1). Var olan maddelere dokunmaz. */
export async function seedCheckItems(client: PrismaClient, unitId: string): Promise<void> {
  await client.checkItem.createMany({ data: DEFAULT_CHECK_ITEMS.map((i) => ({ unitId, rulesetVersion: "1", ...i })), skipDuplicates: true });
}

/** Birimde hiç sürüm yoksa ilk sürümleri ekler (komisyonun sildiği bir sürüm geri gelmez). */
export async function seedFormVersions(client: PrismaClient, unitId: string): Promise<void> {
  if ((await client.formVersion.count({ where: { document: { unitId } } })) > 0) return;
  const documents = await client.infoDocument.findMany({ where: { unitId, shortName: { in: Object.keys(DEFAULT_FORM_VERSIONS) } }, select: { id: true, shortName: true } });
  await client.formVersion.createMany({
    data: documents.flatMap((d) =>
      DEFAULT_FORM_VERSIONS[d.shortName].map((v) => ({
        documentId: d.id, label: v.label, publishedOn: v.publishedOn ? new Date(`${v.publishedOn}T00:00:00Z`) : null,
        ...(v.header ? { header: v.header as unknown as Prisma.InputJsonValue } : {}),
      })),
    ),
  });
}

/** Demo: panelden yapılan madde ve sürüm değişikliklerini geri alır. */
export async function resetRules(client: PrismaClient, unitId: string): Promise<void> {
  const files = await client.formVersion.findMany({ where: { document: { unitId }, storageKey: { not: null } }, select: { storageKey: true } });
  await client.$transaction([
    client.unit.update({ where: { id: unitId }, data: { rulesetVersion: "1" } }),
    client.checkItem.deleteMany({ where: { unitId } }),
    client.formVersion.deleteMany({ where: { document: { unitId } } }),
  ]);
  await deleteFiles(files.map((f) => f.storageKey!), client);
  await seedCheckItems(client, unitId);
  await seedFormVersions(client, unitId);
}
