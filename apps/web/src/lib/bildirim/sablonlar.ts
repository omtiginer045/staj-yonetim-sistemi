// Bildirim şablonları ve alıcı seçimi (CLAUDE.md "Bildirimler", GR-70). Saf fonksiyonlar: olay ve bağlam
// verilir, her alıcı için başlık, metin ve bağlantı döner. Veritabanını servis (servis.ts) okur.
// Bilinen her geçişin kendi metni vardır; bilinmeyen bir geçiş genel şablonla bildirilir, böylece
// "her durum değişikliğinde bildirim" kuralı yeni durumlarda da sağlanır.
import type { InternshipStatus, Role } from "../../generated/prisma/enums.ts";
import { STATUS_NAMES } from "../durumlar.ts";

export type Recipient = {
  id: string;
  name: string;
  email: string;
  role: Role;
  unitIsDemo: boolean;
  emailNotifications: boolean;
  telegramChatId: string | null;
  telegramNotifications: boolean;
};

export type ItemNote = { item: number; title: string; reason: string };

export type InternshipSummary = {
  id: string;
  kind: "SUMMER" | "TERM";
  companyName: string | null;
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null;
};

export type StatusChangeContext = {
  type: "STATUS_CHANGED";
  from: InternshipStatus | null;
  to: InternshipStatus;
  note: string | null;
  internship: InternshipSummary;
  student: Recipient & { studentNumber: string | null };
  advisor: Recipient | null;
  commission: Recipient[];
  /** AI_CHECK'ten çıkışta: bu denetimin sonucu (olay checkResultId taşır). */
  check: { rulesetDefined: boolean; formType: string | null; wrong: ItemNote[] } | null;
  /** NEEDS_FIX → COMMISSION_REVIEW: öğrencinin itiraz ettiği maddeler ve gerekçeleri. */
  objections: ItemNote[];
  /** Komisyon reddi: öğrencinin yeniden yükleyeceği evrakların adları. */
  fixDocuments: string[];
};

/** Durum değiştirmeyen komisyon olayları: onay (11. adım) ve onay belgesi (GR-25). */
export type CommissionActionContext = {
  type: "COMMISSION_APPROVED" | "APPROVAL_LETTER" | "GRADE_ENTERED";
  internship: InternshipSummary;
  student: Recipient;
};

export type SgkReminderContext = {
  type: "SGK_REMINDER";
  internship: InternshipSummary;
  student: Recipient;
};

/** GR-64, GR-65: komisyon cevaplanamayan soruyu cevapladı, yapay zekânın cevabını doğruladı ya da düzeltti. */
export type ChatReviewResult = "cevaplandi" | "dogrulandi" | "duzeltildi";
export type ChatAnsweredContext = { type: "CHAT_ANSWERED"; question: string; student: Recipient; result?: ChatReviewResult; answer?: string | null };
export type ChatUnansweredContext = { type: "CHAT_UNANSWERED"; question: string; commission: Recipient[] };

export type EventContext = StatusChangeContext | SgkReminderContext | CommissionActionContext | ChatAnsweredContext | ChatUnansweredContext;

export type BuiltNotification = { recipient: Recipient; title: string; body: string; link: string | null };

export const LINKS = { STUDENT: "/ogrenci/basvuru", COMMISSION: "/komisyon", ADVISOR: "/danisman", CHATBOT: "/komisyon/chatbot", MY_QUESTIONS: "/ogrenci/sorularim" } as const;

/** Komisyon bildirimi ilgili başvurunun inceleme sayfasına gider. */
export const commissionLink = (internshipId: string) => `/komisyon/basvurular/${internshipId}`;

/** YYYY-MM-DD → GG.AA.YYYY */
export function formatDay(iso: string | null): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/**
 * "Madde 7, firma telefonu: …" (CLAUDE.md "Arayüz": hata mesajı maddeyi ve gerekçeyi söyler). Denetim servisinin
 * gerekçesi zaten bu önekle başlar ve olduğu gibi kullanılır; öğrencinin itiraz metnine önek eklenir.
 */
export function itemLine({ item, title, reason }: ItemNote): string {
  if (new RegExp(`^Madde ${item}\\b`).test(reason)) return reason;
  const short = title.split(":")[0].trim();
  // Kısaltmayla başlayan başlık (TC kimlik numarası) olduğu gibi kalır.
  const lower = /^\p{Lu}\p{Ll}/u.test(short) ? short.charAt(0).toLocaleLowerCase("tr-TR") + short.slice(1) : short;
  return `Madde ${item}, ${lower}: ${reason}`;
}

const bullets = (items: ItemNote[]) => items.map((i) => `• ${itemLine(i)}`).join("\n");

function period(i: InternshipSummary): string {
  return `${i.companyName ?? "Firma girilmedi"} · ${formatDay(i.startDate)} – ${formatDay(i.endDate)}`;
}

type Message = { title: string; body: string };

/** Öğrenciye giden metin. Her geçiş için bir metin vardır; bilinmeyen geçişte genel metin. */
export function studentMessage(ctx: StatusChangeContext): Message {
  const { from, to, note, check } = ctx;
  const key = `${from ?? ""}>${to}`;
  switch (key) {
    case "DRAFT>AI_CHECK":
      return {
        title: "Başvurunuz alındı",
        body: "Başvurunuz yapay zekâ denetimine gönderildi. Sonuç genellikle birkaç dakika içinde başvuru sayfanızda olur; ayrıca bildirim alırsınız.",
      };
    case "AI_CHECK>COMMISSION_REVIEW":
      if (check && !check.rulesetDefined) {
        return {
          title: "Belgeniz komisyona iletildi",
          body: `Belge ${check.formType ?? "bilinmeyen form"} olarak tanındı. Bu form için yapay zekâ kural seti henüz tanımlı değil; başvurunuz reddedilmedi, komisyon belgeyi elle inceleyecek.`,
        };
      }
      return { title: "Denetim tamamlandı: hata bulunmadı", body: "Yapay zekâ denetimi bütün maddeleri doğru buldu. Başvurunuz komisyon onayını bekliyor." };
    case "AI_CHECK>NEEDS_FIX":
      if (check?.wrong.length) {
        return {
          title: "Başvurunuzda düzeltilmesi gereken maddeler var",
          body:
            `Yapay zekâ denetimi ${check.wrong.length} maddeyi yanlış buldu:\n${bullets(check.wrong)}\n\n` +
            "Staj kabul formunu düzeltip yeniden yükleyin. Bir maddenin yanlış değerlendirildiğini düşünüyorsanız başvuru sayfanızdan gerekçe yazarak itiraz edebilirsiniz.",
        };
      }
      return { title: "Belgeniz denetlenemedi", body: `${note ?? "Belge okunamadı."}\n\nBelgeyi yeniden yükleyip başvuruyu tekrar gönderin.` };
    case "NEEDS_FIX>DRAFT":
      return { title: "Düzeltmeye başladınız", body: "Başvurunuz taslağa döndü. Hatalı belgeyi yeniden yükleyip başvuruyu tekrar gönderin." };
    case "NEEDS_FIX>COMMISSION_REVIEW":
      return {
        title: "İtirazınız komisyona iletildi",
        body: `Başvurunuz "itirazlı" işaretiyle komisyona gönderildi.${ctx.objections.length ? ` İtiraz ettiğiniz maddeler: ${ctx.objections.map((o) => o.item).join(", ")}.` : ""} Komisyonun kararı size bildirilecek.`,
      };
    case "COMMISSION_REVIEW>NEEDS_FIX":
      return {
        title: "Komisyon başvurunuzu düzeltmeye gönderdi",
        body:
          `${note ? `Gerekçe: ${note}\n\n` : ""}` +
          `${ctx.fixDocuments.length ? `Yeniden yüklemeniz gereken evraklar: ${ctx.fixDocuments.join(", ")}.\n` : ""}` +
          "Evrakı düzeltip yeniden yükleyin ve başvuruyu tekrar gönderin.",
      };
    case "DRAFT>COMMISSION_REVIEW":
      return { title: "Düzeltilen başvurunuz komisyona iletildi", body: "İstenen evrakları yeniden yüklediniz; başvurunuz komisyonun incelemesine döndü." };
    case "COMMISSION_REVIEW>SENT_TO_OFFICE":
      return {
        title: "Bilgileriniz staj bürosuna gönderildi",
        body: "Onaylı başvurunuz sigorta (SGK 4A işe giriş) işlemleri için fakülte staj bürosuna iletildi. Stajınızdan birkaç gün önce SGK kontrolü için hatırlatma alacaksınız.",
      };
    case "LOGBOOK_REVIEW>LOGBOOK_PENDING":
      return {
        title: "Defterinizdeki bazı sayfalar kabul edilmedi",
        body: `${note ? `Komisyonun notu: ${note}\n\n` : ""}Reddedilen sayfaları düzeltip defterin tamamını tek PDF olarak yeniden yükleyin.`,
      };
  }
  switch (to) {
    case "SGK_CHECK":
      return {
        title: "SGK işe giriş kontrolü",
        body: `Stajınız ${formatDay(ctx.internship.startDate)} tarihinde başlıyor. e-Devlet'ten 4A SGK işe giriş kaydınızın yapıldığını kontrol edin ve başvuru sayfanızda işaretleyin. SGK girişi olmadan staja başlanmaz.`,
      };
    case "IN_INTERNSHIP":
      return { title: "Stajınız başladı", body: "İyi stajlar! Staj defterinizi her gün doldurmayı ve firmaya imzalatmayı unutmayın." };
    case "LOGBOOK_PENDING":
      return { title: "Staj defteri ve video bekleniyor", body: "Staj defterinizi taranmış tek PDF olarak yükleyin ve staj videonuzun bağlantısını girin." };
    case "LOGBOOK_REVIEW":
      return { title: "Defteriniz incelemede", body: "Staj defteriniz komisyonun incelemesinde. Reddedilen sayfa olursa size bildirilecek." };
    case "RECORD_PENDING":
      return { title: "Defteriniz kabul edildi", body: "Staj defteriniz kabul edildi. Sicil fişi komisyona ulaşıp yüklendiğinde stajınız onaylanacak." };
    case "APPROVED":
      return { title: "Stajınız onaylandı", body: "Staj komisyonu defterinizi, videonuzu ve sicil fişinizi onayladı. Stajınız danışmanınıza aktarılacak." };
    case "TRANSFERRED":
      return { title: "Stajınız danışmanınıza aktarıldı", body: "Staj komisyonu tamamladı, danışmanınızın not girişi bekleniyor." }; // GR-52
  }
  const change = from ? `${STATUS_NAMES[from]} → ${STATUS_NAMES[to]}` : STATUS_NAMES[to];
  return { title: "Başvurunuzun durumu değişti", body: `${change}.${note ? `\n\n${note}` : ""}` };
}

function statusChangeNotifications(ctx: StatusChangeContext): BuiltNotification[] {
  const out: BuiltNotification[] = [{ recipient: ctx.student, ...studentMessage(ctx), link: LINKS.STUDENT }];
  const who = `${ctx.student.name}${ctx.student.studentNumber ? ` (${ctx.student.studentNumber})` : ""}`;
  const key = `${ctx.from ?? ""}>${ctx.to}`;

  const link = commissionLink(ctx.internship.id);
  if (key === "AI_CHECK>COMMISSION_REVIEW") {
    const manual = ctx.check && !ctx.check.rulesetDefined;
    const body = `${period(ctx.internship)}\n${manual ? `Belge ${ctx.check?.formType ?? "bilinmeyen form"} olarak tanındı; kural seti tanımlı değil, elle incelenmeli.` : "Yapay zekâ denetimi hata bulmadı."}`;
    for (const r of ctx.commission) out.push({ recipient: r, title: `Yeni başvuru: ${who}`, body, link });
  }
  if (key === "NEEDS_FIX>COMMISSION_REVIEW") {
    const body = `${period(ctx.internship)}\nÖğrenci yapay zekânın yanlış bulduğu maddelere itiraz etti:\n${ctx.objections.length ? bullets(ctx.objections) : "(itiraz gerekçesi bulunamadı)"}`;
    for (const r of ctx.commission) out.push({ recipient: r, title: `İtirazlı başvuru: ${who}`, body, link });
  }
  if (key === "DRAFT>COMMISSION_REVIEW") {
    const body = `${period(ctx.internship)}\nÖğrenci düzeltme istediğiniz evrakları yeniden yükledi.`;
    for (const r of ctx.commission) out.push({ recipient: r, title: `Düzeltilen başvuru: ${who}`, body, link });
  }
  if (ctx.to === "TRANSFERRED" && ctx.advisor) {
    out.push({ recipient: ctx.advisor, title: `Yeni staj aktarıldı: ${who}`, body: `${period(ctx.internship)}\nStaj komisyonu tamamladı; not girişinizi bekliyor.`, link: LINKS.ADVISOR });
  }
  return out;
}

/** Olayın bütün alıcıları için bildirimler. Aynı kişi iki kez listelenmez (ilk metin kalır). */
export function buildNotifications(ctx: EventContext): BuiltNotification[] {
  let list: BuiltNotification[];
  switch (ctx.type) {
    case "STATUS_CHANGED":
      list = statusChangeNotifications(ctx);
      break;
    case "COMMISSION_APPROVED":
      list = [{
        recipient: ctx.student,
        title: "Başvurunuz komisyon tarafından onaylandı",
        body: "Staj komisyonu başvurunuzu onayladı. Bilgileriniz sigorta işlemleri için kısa süre içinde staj bürosuna gönderilecek.",
        link: LINKS.STUDENT,
      }];
      break;
    case "APPROVAL_LETTER":
      list = [{
        recipient: ctx.student,
        title: "Onay belgeniz hazır",
        body: "Staj komisyonunun imzalı onay belgesi başvuru sayfanıza eklendi; oradan indirebilirsiniz.",
        link: LINKS.STUDENT,
      }];
      break;
    case "GRADE_ENTERED":
      list = [{
        recipient: ctx.student,
        title: "Danışmanınız staj notunuzu girdi",
        body: "Danışmanınız staj notunuzun OBS'ye girildiğini işaretledi. Notunuzu OBS'den görebilirsiniz; staj süreciniz tamamlandı.",
        link: LINKS.STUDENT,
      }];
      break;
    case "SGK_REMINDER":
      list = [{
        recipient: ctx.student,
        title: "SGK işe giriş hatırlatması",
        body: `Stajınız ${formatDay(ctx.internship.startDate)} tarihinde başlıyor (${ctx.internship.companyName ?? "firma"}). e-Devlet'ten 4A SGK işe giriş kaydınızın yapıldığını kontrol edin.`,
        link: LINKS.STUDENT,
      }];
      break;
    case "CHAT_ANSWERED":
      list = [{ recipient: ctx.student, ...chatAnsweredMessage(ctx), link: LINKS.MY_QUESTIONS }];
      break;
    case "CHAT_UNANSWERED":
      list = ctx.commission.map((r) => ({ recipient: r, title: "Chatbot bir soruyu cevaplayamadı", body: `"${ctx.question}"`, link: LINKS.CHATBOT }));
      break;
  }
  const seen = new Set<string>();
  return list.filter((n) => !seen.has(n.recipient.id) && seen.add(n.recipient.id));
}

const CHAT_TITLES: Record<ChatReviewResult, string> = {
  cevaplandi: "Sorunuz cevaplandı",
  dogrulandi: "Chatbot'un cevabı doğrulandı",
  duzeltildi: "Chatbot'un cevabı düzeltildi",
};

const CHAT_LEADS: Record<ChatReviewResult, string> = {
  cevaplandi: "Staj komisyonu sorunuzu cevapladı.",
  dogrulandi: "Staj komisyonu chatbot'un sorunuza verdiği cevabı inceledi ve doğru buldu.",
  duzeltildi: "Staj komisyonu chatbot'un sorunuza verdiği cevabı inceledi ve düzeltti; doğru cevap aşağıda.",
};

export function chatAnsweredMessage(ctx: ChatAnsweredContext): { title: string; body: string } {
  const result = ctx.result ?? "cevaplandi";
  const answer = ctx.answer?.trim();
  return {
    title: CHAT_TITLES[result],
    body: `${CHAT_LEADS[result]}\nSoru: "${ctx.question}"${answer ? `\nCevap: ${answer}` : ""}`,
  };
}
