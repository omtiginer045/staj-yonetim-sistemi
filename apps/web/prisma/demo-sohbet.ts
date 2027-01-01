// Demo chatbot soruları (13. adım): komisyonun chatbot ekranı boş görünmesin diye sabit metinli örnekler.
// Gemini'ye istek gitmez; metinler kaynaklardan elle yazıldı. Sorular demo öğrencisinindir (kullanıcıyla silinir).
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import { OFF_TOPIC_TEXT, UNKNOWN_TEXT_STUDENT } from "../src/lib/sohbet/karar.ts";
import { LINKS } from "../src/lib/bildirim/sablonlar.ts";
import { infoCenterSettings } from "./bilgi-merkezi-verisi.ts";

/** Seed örneklerini ziyaretçilerin sorularından ayırır: "başvurumu sıfırla" yalnızca ziyaretçinin sorularını siler. */
export const DEMO_CHAT_PROVIDER = "demo";

/** Kaynaklarda cevabı olmayan örnek; değerlendirmede de "bilinmiyor" beklenir (test-data/sohbet/sorular.csv, 15). */
const UNANSWERED = "Staj sırasında yıllık izin kullanabilir miyim?";

const daysAgo = (n: number, hour = 10) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(hour, 0, 0, 0);
  return d;
};

export async function seedDemoChat(prisma: PrismaClient, unitId: string, ids: { studentId: string; commissionId: string }): Promise<void> {
  const elKitabi = infoCenterSettings()["kaynak.el_kitabi"];
  const base = { unitId, userId: ids.studentId, provider: DEMO_CHAT_PROVIDER, model: "sabit metin", promptVersion: "1", durationMs: 4200 };
  const reviewed = (n: number) => ({ reviewedById: ids.commissionId, reviewedAt: daysAgo(n, 15) });

  const sgk = "Hayır. Yurt dışında yapılan stajlarda SGK girişi istenmez; bölüm onayı yeterlidir.";
  const corrected = "Yaz stajı tam 20 iş günüdür; eksik de fazla da kabul edilmez (EK-1 denetim kuralları madde 26). El kitabındaki \"1 gün fazla olsa da olur\" ifadesi bu sistemde geçerli değildir; tarihleri Bilgi Merkezi'ndeki hesaplayıcıyla kontrol et.";
  await prisma.chatQuestion.createMany({
    data: [
      {
        ...base, ...reviewed(6), createdAt: daysAgo(7),
        question: "Yurt dışında staj yaparsam SGK girişi gerekir mi?",
        answer: sgk, outcome: "ANSWERED", modelAnswer: sgk,
        sources: [{ id: "el-kitabi-12", label: "El kitabı · Genel bilgilendirme: teslim, başlangıç günü ve yurt dışı staj (s. 16)", href: `${elKitabi}#page=16` }],
        review: "VERIFIED", reviewedAnswer: sgk, kbQuestion: "Yurt dışında staj yaparsam SGK girişi gerekir mi?", inKnowledgeBase: true, showInFaq: true,
      },
      {
        ...base, ...reviewed(4), createdAt: daysAgo(5),
        question: "Stajım 20 iş günü olmalı ama bir gün fazla yazsam olur mu?",
        answer: "El kitabına göre staj günleri hesaplanırken 1 gün fazla olsa da olur, eksik olmamalıdır.",
        modelAnswer: "El kitabına göre staj günleri hesaplanırken 1 gün fazla olsa da olur, eksik olmamalıdır.",
        outcome: "ANSWERED",
        sources: [{ id: "el-kitabi-12", label: "El kitabı · Genel bilgilendirme: teslim, başlangıç günü ve yurt dışı staj (s. 16)", href: `${elKitabi}#page=16` }],
        review: "CORRECTED", reviewedAnswer: corrected, kbQuestion: "Staj 20 iş gününden bir gün fazla olabilir mi?", inKnowledgeBase: true, showInFaq: true,
      },
      {
        ...base, createdAt: daysAgo(2),
        question: "Staj defterini kaç sayfa yazmalıyım?",
        answer: "Staj defterinde her staj günü için en az 1 sayfa doldurulmalıdır; her sayfa işyeri sorumlusu tarafından imzalanıp kaşelenmelidir.",
        modelAnswer: "Staj defterinde her staj günü için en az 1 sayfa doldurulmalıdır; her sayfa işyeri sorumlusu tarafından imzalanıp kaşelenmelidir.",
        outcome: "ANSWERED",
        sources: [{ id: "el-kitabi-8", label: "El kitabı · Staj sicil fişi ve staj defteri (s. 11)", href: `${elKitabi}#page=11` }],
      },
      {
        ...base, createdAt: daysAgo(1),
        question: UNANSWERED,
        answer: UNKNOWN_TEXT_STUDENT, outcome: "UNKNOWN", sources: [], modelAnswer: null,
        note: "Model cevabın kaynaklarda olmadığını söyledi.",
      },
      {
        ...base, createdAt: daysAgo(1, 12),
        question: "Öğrenci e-postama giremiyorum, şifremi nasıl sıfırlarım?",
        answer: OFF_TOPIC_TEXT, outcome: "OFF_TOPIC", sources: [], modelAnswer: null,
      },
    ],
  });
  // Cevaplanamayan soru komisyona bildirim olarak düşer (GR-64); gerçek akışta bildirim servisi üretir.
  await prisma.notification.create({
    data: {
      userId: ids.commissionId, link: LINKS.CHATBOT,
      title: "Chatbot bir soruyu cevaplayamadı",
      body: `"${UNANSWERED}"`,
      createdAt: daysAgo(1),
    },
  });
}
