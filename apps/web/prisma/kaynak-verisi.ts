// Chatbot kaynakları (13. adım): yönerge, el kitabı (PDF'lerden çıkarıldı) ve staj komisyonunun sayfasından yazılan
// metin (17a) depo kökündeki data/kaynaklar/*.md'dedir; elle gözden geçirildi. Komisyon bu metni düzenlemez; her seed birimin parçalarını dosyadan yeniden yazar.
// Çalışma anında (Vercel) data/ okunmaz: parçalar knowledge_chunks tablosundan gelir.
import { readFileSync } from "node:fs";
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import type { KnowledgeSource } from "../src/generated/prisma/enums.ts";
import { parseSourceMarkdown } from "../src/lib/sohbet/kaynak-metni.ts";

const FILES: [KnowledgeSource, string][] = [
  ["YONERGE", "yonerge.md"],
  ["EL_KITABI", "el_kitabi.md"],
  ["KOMISYON_SAYFASI", "komisyon_sayfasi.md"],
];

export async function seedKnowledge(prisma: PrismaClient, unitId: string): Promise<number> {
  const rows = FILES.flatMap(([source, file]) =>
    parseSourceMarkdown(readFileSync(new URL(`../../../data/kaynaklar/${file}`, import.meta.url), "utf8"))
      .map((s, index) => ({ unitId, source, title: s.title, page: s.page, text: s.text, sortOrder: index + 1 })),
  );
  await prisma.$transaction([
    prisma.knowledgeChunk.deleteMany({ where: { unitId } }),
    prisma.knowledgeChunk.createMany({ data: rows }),
  ]);
  return rows.length;
}
