// Chatbot'un kararları (saf, testli). Model okur ve yazar; öğrenciye ne gösterileceğine burası karar verir:
// kaynaksız ya da kaynakta olmayan tarihli cevap gösterilmez (GR-61, GR-62), tarih hesabını kod yapar (GR-62),
// konu dışı soruya sabit metin (GR-63), cevaplanamayan soru komisyona (GR-64), başvuru durumu veritabanından (GR-67).
import { STATUS_NAMES } from "../durumlar.ts";
import { formatIso, planSummerInternship, type Calendar } from "../is-gunu.ts";
import { stepForStatus, stepNotice } from "../bilgi-merkezi.ts";
import type { Chunk } from "./parcalar.ts";
import { unsupportedDates } from "./tarihler.ts";

export type ChatKind = "cevap" | "konu_disi" | "bilinmiyor" | "tarih_hesabi" | "basvuru_durumu";

/** Denetim servisinin POST /sohbet cevabı (modelin okuması). */
export type ChatReading = {
  tur: ChatKind;
  cevap: string | null;
  kaynaklar: string[];
  hesap: { baslangic: string | null; cumartesi: boolean | null } | null;
};

export type ChatOutcome = "ANSWERED" | "OFF_TOPIC" | "UNKNOWN" | "CALCULATION" | "STATUS" | "ERROR";

export type Decision = {
  outcome: ChatOutcome;
  /** null: metni çağıran kurar (UNKNOWN için role göre, STATUS için veritabanından). */
  answer: string | null;
  sourceIds: string[];
  /** Kodun gerekçesi (komisyon görür; FO-10). */
  note: string | null;
};

export const OFF_TOPIC_TEXT =
  "Bu soru staj süreciyle ilgili görünmüyor; ben yalnızca staj konusundaki soruları cevaplayabilirim. "
  + "E-posta, hesap ya da ders gibi konular için ilgili birime başvurun.";

export const UNKNOWN_TEXT_STUDENT =
  "Bu sorunun cevabını staj kaynaklarında bulamadım. Sorunuzu staj komisyonuna ilettim; cevaplandığında bildirim alacaksınız.";

export const UNKNOWN_TEXT_STAFF = "Bu sorunun cevabını staj kaynaklarında bulamadım. (Soru komisyona iletilmez: yalnızca öğrenci soruları iletilir.)";

export const BUSY_TEXT = "Şu an cevap veremiyorum (yapay zekâ servisi yoğun ya da ulaşılamıyor). Birkaç dakika sonra yeniden deneyin.";

export function decide(reading: ChatReading, ctx: { chunks: Chunk[]; calendar: Calendar; workdays: number }): Decision {
  const ids = new Set(ctx.chunks.map((c) => c.id));
  const sourceIds = reading.kaynaklar.filter((id) => ids.has(id));
  switch (reading.tur) {
    case "konu_disi":
      return { outcome: "OFF_TOPIC", answer: OFF_TOPIC_TEXT, sourceIds: [], note: null };
    case "bilinmiyor":
      return { outcome: "UNKNOWN", answer: null, sourceIds, note: "Model cevabın kaynaklarda olmadığını söyledi." };
    case "basvuru_durumu":
      return { outcome: "STATUS", answer: null, sourceIds: [], note: null };
    case "tarih_hesabi":
      return { outcome: "CALCULATION", answer: calculationText(reading.hesap, ctx.calendar, ctx.workdays), sourceIds: ["kurallar"], note: null };
    case "cevap": {
      const answer = reading.cevap?.trim() ?? "";
      if (!answer) return { outcome: "UNKNOWN", answer: null, sourceIds, note: "Model boş cevap verdi." };
      if (!sourceIds.length) return { outcome: "UNKNOWN", answer: null, sourceIds, note: "Model cevabın dayandığı kaynağı göstermedi." };
      const cited = ctx.chunks.filter((c) => sourceIds.includes(c.id));
      const bad = unsupportedDates(answer, ctx.chunks.map((c) => c.text));
      if (bad.length) {
        return { outcome: "UNKNOWN", answer: null, sourceIds, note: `Cevaptaki tarih kaynaklarda yok: ${bad.join(", ")}.` };
      }
      return { outcome: "ANSWERED", answer, sourceIds: cited.map((c) => c.id), note: null };
    }
  }
}

const WEEKDAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const withDay = (iso: string) => `${formatIso(iso)} ${WEEKDAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()]}`;

/** Tarih hesabı (GR-62): model yalnızca başlangıcı okur; bitişi ve uyarıları Bilgi Merkezi'nin hesaplayıcısı verir. */
export function calculationText(input: ChatReading["hesap"], calendar: Calendar, workdays: number): string {
  const start = input?.baslangic ?? null;
  if (!start || !/^\d{4}-\d{2}-\d{2}$/.test(start)) {
    return "Hesap için staj başlangıç tarihini yazın (ör. \"20 Temmuz 2026'da başlarsam stajım ne zaman biter?\"). Bilgi Merkezi'ndeki tarih hesaplayıcıyı da kullanabilirsiniz.";
  }
  const saturday = input?.cumartesi === true;
  const plan = planSummerInternship({ start, workdays, saturdayWork: saturday }, calendar);
  if (!plan.ok) return `${plan.error} Bilgi Merkezi'ndeki tarih hesaplayıcıyı da kullanabilirsiniz.`;
  const lines = [
    `${withDay(start)} tarihinde başlayan, cumartesi ${saturday ? "çalışılan" : "çalışılmayan"} ${workdays} iş günlük yaz stajı ${withDay(plan.end)} tarihinde biter.`,
  ];
  const holidays = plan.skipped.filter((s) => s.reason !== "Pazar" && s.reason !== "Cumartesi");
  if (holidays.length) lines.push(`Sayılmayan bayram günleri: ${holidays.map((h) => `${formatIso(h.date)} (${h.reason})`).join(", ")}.`);
  lines.push(...plan.warnings);
  if (input?.cumartesi === null || input?.cumartesi === undefined) lines.push("Cumartesi çalışacaksanız bunu da yazın; hesap değişir.");
  lines.push("Hesap akademik takvim ve tatil verisinden yapıldı (Bilgi Merkezi'ndeki tarih hesaplayıcıyla aynı).");
  return lines.join("\n");
}

export type StatusInput = {
  status: string;
  approvedAt: Date | null;
  gradedAt: Date | null;
  wrongItems: { item: number; reason: string }[];
} | null;

const STATUS_HINTS: Record<string, string> = {
  DRAFT: "Başvurunuz taslak; evraklarınızı yükleyip gönderin.",
  AI_CHECK: "EK-1 formunuz yapay zekâ ile denetleniyor; sonuç gelince bildirim alacaksınız.",
  NEEDS_FIX: "Düzeltilmesi gereken maddeler var; başvuru sayfanızdan düzeltip yeniden gönderin.",
  COMMISSION_REVIEW: "Başvurunuz komisyon onayı bekliyor.",
  SENT_TO_OFFICE: "Başvurunuz staj bürosuna gönderildi. Staj başlangıcından 3 gün önce e-Devlet'ten SGK işe giriş kaydınızı kontrol edin.",
  SGK_CHECK: "e-Devlet'ten 4A SGK işe giriş kaydınızı kontrol edip başvuru sayfanızda işaretleyin.",
  IN_INTERNSHIP: "Stajınız sürüyor; staj defterinizi düzenli doldurun.",
  LOGBOOK_PENDING: "Staj defterinizi ve video bağlantınızı yüklemeniz bekleniyor.",
  LOGBOOK_REVIEW: "Defteriniz komisyon incelemesinde.",
  RECORD_PENDING: "Defteriniz kabul edildi; sicil fişinizin işlenmesi bekleniyor.",
  APPROVED: "Stajınız onaylandı; danışmanınıza aktarılması bekleniyor.",
  TRANSFERRED: "Staj komisyonu tamamladı, danışmanınızın not girişi bekleniyor.",
};

/** GR-67: öğrencinin kendi başvuru durumu, modele gitmeden veritabanından. */
export function statusText(role: string, internship: StatusInput, steps: { number: number; statuses: readonly string[] }[]): string {
  if (role !== "STUDENT") return "Başvuru durumu yalnızca öğrenci hesabında gösterilir.";
  if (!internship) return "Henüz bir staj başvurunuz yok. Başvuruyu \"Başvurum\" sayfasından yapabilirsiniz; süreç Bilgi Merkezi'nin 1. adımından başlar.";
  const { status } = internship;
  let hint = STATUS_HINTS[status] ?? "";
  if (status === "COMMISSION_REVIEW" && internship.approvedAt) hint = "Komisyon başvurunuzu onayladı; staj bürosuna gönderilmesi bekleniyor.";
  if (status === "TRANSFERRED" && internship.gradedAt) hint = "Danışmanınız staj notunuzu girdi; staj süreciniz tamamlandı.";
  const lines = [`Başvurunuzun durumu: ${STATUS_NAMES[status] ?? status}.`];
  if (hint) lines.push(hint);
  if (status === "NEEDS_FIX" && internship.wrongItems.length) lines.push(...internship.wrongItems.map((w) => `- ${w.reason}`));
  const step = stepForStatus(steps, status);
  if (typeof step === "number") lines.push(stepNotice(step, status));
  lines.push("Ayrıntılar ve zaman çizelgesi \"Başvurum\" sayfasında.");
  return lines.join("\n");
}
