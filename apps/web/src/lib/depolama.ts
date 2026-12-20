// Dosya depolama (FO-03). Dosyalar tahmin edilemez bir anahtarla saklanır ve yalnızca yetki denetimli uçtan
// (/api/belgeler/[id]) sunulur. Sürücü şimdilik PostgreSQL tablosudur (stored_files): yeni bağımlılık ve hesap
// gerekmez, demo örnekleri seed ile doğrudan yüklenir. Defterler gibi büyük dosyalar için S3 gerekirse
// (12. adım) bu dosyaya yeni bir sürücü eklenir; çağıranlar putFile / getFile'ı kullanmaya devam eder.
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { prisma as defaultClient } from "./db.ts";

export function newStorageKey(): string {
  return randomBytes(32).toString("base64url");
}

export async function putFile(data: Uint8Array, contentType: string, client: PrismaClient = defaultClient): Promise<string> {
  const key = newStorageKey();
  await client.storedFile.create({ data: { key, contentType, size: data.byteLength, data: Buffer.from(data) } });
  return key;
}

export async function getFile(key: string, client: PrismaClient = defaultClient): Promise<{ data: Uint8Array; contentType: string } | null> {
  const file = await client.storedFile.findUnique({ where: { key }, select: { data: true, contentType: true } });
  return file ? { data: new Uint8Array(file.data), contentType: file.contentType } : null;
}

export async function copyFile(key: string, client: PrismaClient = defaultClient): Promise<string | null> {
  const file = await getFile(key, client);
  return file ? putFile(file.data, file.contentType, client) : null;
}

export async function deleteFiles(keys: string[], client: PrismaClient = defaultClient): Promise<void> {
  if (keys.length) await client.storedFile.deleteMany({ where: { key: { in: keys } } });
}
