// Demo biriminin sahte verisi (DEMO_MODE'daki "… olarak dene" düğmeleri bu hesaplarla girer).
// Bütün kişiler ve firmalar uydurmadır. Her adım kendi demo verisini buraya ekler.
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import { seedSettings } from "./ayarlar.ts";
import { seedInfoCenter } from "./bilgi-merkezi-verisi.ts";
import { seedDemoLogbooks } from "./demo-defter.ts";
import { seedDemoSamples } from "./demo-ornekleri.ts";
import { deleteFiles } from "../src/lib/depolama.ts";
import { formatDay, LINKS } from "../src/lib/bildirim/sablonlar.ts";
import { clearDemoApplications, seedDemoApplications } from "./demo-basvurulari.ts";
import { seedDemoChat } from "./demo-sohbet.ts";
import { resetRules } from "../src/lib/kurallar-veri.ts";
import { seedCalendar } from "./takvim-verisi.ts";
import { seedKnowledge } from "./kaynak-verisi.ts";

export const DEMO_UNIT = { shortName: "DEMO", name: "Demo (sahte veri)" };

const at = (iso: string) => new Date(`${iso}T00:00:00Z`);

export async function seedDemo(prisma: PrismaClient): Promise<void> {
  const unit = await prisma.unit.upsert({
    where: { shortName: DEMO_UNIT.shortName },
    update: { name: DEMO_UNIT.name, isDemo: true },
    create: { ...DEMO_UNIT, isDemo: true },
  });
  await seedSettings(prisma, unit.id, { reset: true });
  // Demo staj bürosu adresi: uydurma. Gerçek büro adresi hiçbir zaman seed'e yazılmaz (rapor 11, karar 5).
  await prisma.setting.update({ where: { unitId_key: { unitId: unit.id, key: "staj_burosu.eposta" } }, data: { value: "staj-burosu@example.com" } });
  // Chatbot: demo biriminin günlük toplamı daha düşük (ortak hesaplar ücretsiz katmanı bitirmesin; 13. adım).
  await prisma.setting.update({ where: { unitId_key: { unitId: unit.id, key: "sohbet.birim_gunluk" } }, data: { value: 200 } });
  await seedInfoCenter(prisma, unit.id);
  await seedCalendar(prisma, unit.id, { reset: true });
  await resetRules(prisma, unit.id);
  await seedKnowledge(prisma, unit.id);
  await seedDemoSamples(prisma, unit.id);
  await seedDemoLogbooks(prisma, unit.id); // 12. adım: sahte defterler
  const verified = new Date();
  const base = { unitId: unit.id, emailVerifiedAt: verified, passwordHash: null, isActive: true };

  const commission = await prisma.user.create({
    data: { ...base, role: "COMMISSION", name: "Demo Komisyon Üyesi", email: "demo-komisyon@example.com" },
  });
  const advisor = await prisma.user.create({
    data: { ...base, role: "ADVISOR", name: "Dr. Öğr. Üyesi Demo Danışman", email: "demo-danisman@example.com" },
  });
  await prisma.user.create({
    data: { ...base, role: "ADVISOR", name: "Doç. Dr. İkinci Danışman", email: "demo-danisman2@example.com" },
  });
  const student = await prisma.user.create({
    data: {
      ...base, role: "STUDENT", name: "Deniz Demo", email: "demo-ogrenci@example.com",
      studentNumber: "202213709001", advisorId: advisor.id,
    },
  });
  const transferred = [
    { name: "Ayşe Örnek", number: "202113709002", company: "Kurgu Yazılım A.Ş.", start: "2026-07-20", end: "2026-08-14", status: "TRANSFERRED" as const, graded: false },
    { name: "Mehmet Deneme", number: "202113709003", company: "Hayal Elektronik Ltd. Şti.", start: "2026-08-03", end: "2026-08-28", status: "TRANSFERRED" as const, graded: true },
  ];
  for (const t of transferred) {
    const user = await prisma.user.create({
      data: {
        ...base, role: "STUDENT", name: t.name, studentNumber: t.number, advisorId: advisor.id,
        email: `demo-${t.number}@example.com`,
      },
    });
    const internship = await prisma.internship.create({
      data: {
        studentId: user.id, unitId: unit.id, companyName: t.company, startDate: at(t.start), endDate: at(t.end),
        workdays: 20, status: t.status,
        // Not girildi işareti durum değil, alandır (rapor 12, karar 7).
        ...(t.graded ? { gradedAt: new Date("2026-10-20T09:00:00Z"), gradedById: advisor.id } : {}),
        statusHistory: { create: [{ fromStatus: "APPROVED", toStatus: "TRANSFERRED", changedById: commission.id, note: "Demo verisi" }] },
      },
    });
    // Danışman panelindeki bildirimler (10. adım): aktarımda danışmana giden metinle aynı.
    await prisma.notification.create({
      data: {
        userId: advisor.id, internshipId: internship.id, link: LINKS.ADVISOR,
        title: `Yeni staj aktarıldı: ${t.name} (${t.number})`,
        body: `${t.company} · ${formatDay(t.start)} – ${formatDay(t.end)}\nStaj komisyonu tamamladı; not girişinizi bekliyor.`,
        readAt: t.graded ? new Date() : null,
      },
    });
  }
  for (const user of [student]) {
    await prisma.advisorChange.create({ data: { studentId: user.id, newAdvisorId: advisor.id, changedById: user.id } });
  }
  await seedDemoApplications(prisma, unit.id); // komisyon paneli (11. adım)
  await seedDemoChat(prisma, unit.id, { studentId: student.id, commissionId: commission.id }); // chatbot (13. adım)
}

/** Demo biriminin bütün verisini siler (kullanıcılar, onlara bağlı kayıtlar, belgeler ve dosyaları, Bilgi Merkezi içeriği, demo örnekleri). Ayarlar seedDemo'da sıfırlanır. */
export async function clearDemo(prisma: PrismaClient): Promise<void> {
  const unit = await prisma.unit.findUnique({ where: { shortName: DEMO_UNIT.shortName } });
  if (!unit) return;
  const users = await prisma.user.findMany({ where: { unitId: unit.id }, select: { id: true } });
  const ids = users.map((u) => u.id);
  await clearDemoApplications(prisma, unit.id); // büro gönderimleri ve Excel dosyaları da
  const [documents, samples] = await Promise.all([
    prisma.document.findMany({ where: { internship: { unitId: unit.id } }, select: { storageKey: true } }),
    prisma.demoSample.findMany({ where: { unitId: unit.id }, select: { storageKey: true } }),
  ]);
  await prisma.$transaction([
    prisma.internship.deleteMany({ where: { unitId: unit.id } }),
    prisma.advisorChange.deleteMany({ where: { OR: [{ studentId: { in: ids } }, { changedById: { in: ids } }] } }),
    prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } }),
    prisma.user.updateMany({ where: { unitId: unit.id }, data: { advisorId: null } }),
    prisma.user.deleteMany({ where: { unitId: unit.id } }),
    prisma.infoStep.deleteMany({ where: { unitId: unit.id } }),
    prisma.infoDocument.deleteMany({ where: { unitId: unit.id } }),
    prisma.announcement.deleteMany({ where: { unitId: unit.id } }),
    prisma.demoSample.deleteMany({ where: { unitId: unit.id } }),
    prisma.knowledgeChunk.deleteMany({ where: { unitId: unit.id } }), // chatbot soruları kullanıcılarla birlikte silinir
  ]);
  await deleteFiles([...documents, ...samples].map((d) => d.storageKey), prisma);
}
