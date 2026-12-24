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
        title: "Başvurun alındı",
        body: "Başvurun yapay zekâ denetimine gönderildi. Sonuç genellikle birkaç dakika içinde başvuru sayfanda olur; ayrıca bildirim alırsın.",
      };
    case "AI_CHECK>COMMISSION_REVIEW":
      if (!check) {
        return { title: "Belgen komisyona iletildi", body: `${note ?? "Belge yapay zekâ ile denetlenmedi."} Senin bir şey yapman gerekmiyor.` };
      }
      if (!check.rulesetDefined) {
        return {
          title: "Belgen komisyona iletildi",
          body: `Belge ${check.formType ?? "bilinmeyen form"} olarak tanındı. Bu form için yapay zekâ kural seti henüz tanımlı değil; başvurun reddedilmedi, komisyon belgeyi elle inceleyecek.`,
        };
      }
      return { title: "Denetim tamamlandı: hata bulunmadı", body: "Yapay zekâ denetimi bütün maddeleri doğru buldu. Başvurun komisyon onayını bekliyor." };
    case "AI_CHECK>NEEDS_FIX":
      if (check?.wrong.length) {
        return {
          title: "Başvurunda düzeltilmesi gereken maddeler var",
          body:
            `Yapay zekâ denetimi ${check.wrong.length} maddeyi yanlış buldu:\n${bullets(check.wrong)}\n\n` +
            "Staj kabul formunu düzeltip yeniden yükle. Bir maddenin yanlış değerlendirildiğini düşünüyorsan başvuru sayfandan gerekçe yazarak itiraz edebilirsin.",
        };
      }
      return { title: "Belgen denetlenemedi", body: `${note ?? "Belge okunamadı."}\n\nBelgeyi yeniden yükleyip başvuruyu tekrar gönder.` };
    case "NEEDS_FIX>AI_CHECK":
      return { title: "Belgen yeniden denetleniyor", body: "Akademik takvim güncellendiği için komisyon belgeni yeniden denetime gönderdi. Bir şey yapman gerekmiyor; sonuç gelince bildirim alacaksın." };
    case "NEEDS_FIX>DRAFT":
      return { title: "Düzeltmeye başladın", body: "Başvurun taslağa döndü. Hatalı belgeyi yeniden yükleyip başvuruyu tekrar gönder." };
    case "NEEDS_FIX>COMMISSION_REVIEW":
      return {
        title: "İtirazın komisyona iletildi",
        body: `Başvurun "itirazlı" işaretiyle komisyona gönderildi.${ctx.objections.length ? ` İtiraz ettiğin maddeler: ${ctx.objections.map((o) => o.item).join(", ")}.` : ""} Komisyonun kararı size bildirilecek.`,
      };
    case "COMMISSION_REVIEW>NEEDS_FIX":
      return {
        title: "Komisyon başvurunu düzeltmeye gönderdi",
        body:
          `${note ? `Gerekçe: ${note}\n\n` : ""}` +
          `${ctx.fixDocuments.length ? `Yeniden yüklemen gereken evraklar: ${ctx.fixDocuments.join(", ")}.\n` : ""}` +
          "Evrakı düzeltip yeniden yükle ve başvuruyu tekrar gönder.",
      };
    case "DRAFT>COMMISSION_REVIEW":
      return { title: "Düzeltilen başvurun komisyona iletildi", body: "İstenen evrakları yeniden yükledin; başvurun komisyonun incelemesine döndü." };
    case "COMMISSION_REVIEW>SENT_TO_OFFICE":
      return {
        title: "Bilgilerin staj bürosuna gönderildi",
        body: "Onaylı başvurun sigorta (SGK 4A işe giriş) işlemleri için fakülte staj bürosuna iletildi. Stajından birkaç gün önce SGK kontrolü için hatırlatma alacaksın.",
      };
    case "LOGBOOK_REVIEW>LOGBOOK_PENDING":
      return {
        title: "Defterindeki bazı sayfalar kabul edilmedi",
        body: `${note ? `Komisyonun notu: ${note}\n\n` : ""}Reddedilen sayfaları düzeltip defterin tamamını tek PDF olarak yeniden yükle.`,
      };
  }
  switch (to) {
    case "SGK_CHECK":
      return {
        title: "SGK işe giriş kontrolü",
        body: `Stajın ${formatDay(ctx.internship.startDate)} tarihinde başlıyor. e-Devlet'ten 4A SGK işe giriş kaydının yapıldığını kontrol et ve başvuru sayfanda işaretle. SGK girişi olmadan staja başlanmaz.`,
      };
    case "IN_INTERNSHIP":
      return { title: "Stajın başladı", body: "İyi stajlar! Staj defterini her gün doldurmayı ve firmaya imzalatmayı unutma." };
    case "LOGBOOK_PENDING":
      return { title: "Staj defteri ve video bekleniyor", body: "Staj defterini taranmış tek PDF olarak yükle ve staj videonun bağlantısını gir." };
    case "LOGBOOK_REVIEW":
      return { title: "Defterin incelemede", body: "Staj defterin komisyonun incelemesinde. Reddedilen sayfa olursa sana bildirilecek." };
    case "RECORD_PENDING":
      return { title: "Defterin kabul edildi", body: "Staj defterin kabul edildi. Sicil fişi komisyona ulaşıp yüklendiğinde stajın onaylanacak." };
    case "APPROVED":
      return { title: "Stajın onaylandı", body: "Staj komisyonu defterini, videonu ve sicil fişini onayladı. Stajın danışmanına aktarılacak." };
    case "TRANSFERRED":
      return { title: "Stajın danışmanına aktarıldı", body: "Staj komisyonu tamamladı, danışmanının not girişi bekleniyor." }; // GR-52
  }
  const change = from ? `${STATUS_NAMES[from]} → ${STATUS_NAMES[to]}` : STATUS_NAMES[to];
  return { title: "Başvurunun durumu değişti", body: `${change}.${note ? `\n\n${note}` : ""}` };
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
    const body = `${period(ctx.internship)}\nÖğrenci düzeltme istediğin evrakları yeniden yükledi.`;
    for (const r of ctx.commission) out.push({ recipient: r, title: `Düzeltilen başvuru: ${who}`, body, link });
  }
  if (ctx.to === "TRANSFERRED" && ctx.advisor) {
    out.push({ recipient: ctx.advisor, title: `Yeni staj aktarıldı: ${who}`, body: `${period(ctx.internship)}\nStaj komisyonu tamamladı; not girişini bekliyor.`, link: LINKS.ADVISOR });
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
        title: "Başvurun komisyon tarafından onaylandı",
        body: "Staj komisyonu başvurunu onayladı. Bilgilerin sigorta işlemleri için kısa süre içinde staj bürosuna gönderilecek.",
        link: LINKS.STUDENT,
      }];
      break;
    case "APPROVAL_LETTER":
      list = [{
        recipient: ctx.student,
        title: "Onay belgen hazır",
        body: "Staj komisyonunun imzalı onay belgesi başvuru sayfana eklendi; oradan indirebilirsin.",
        link: LINKS.STUDENT,
      }];
      break;
    case "GRADE_ENTERED":
      list = [{
        recipient: ctx.student,
        title: "Danışmanın staj notunu girdi",
        body: "Danışmanın staj notunun OBS'ye girildiğini işaretledi. Notunu OBS'den görebilirsin; staj sürecin tamamlandı.",
        link: LINKS.STUDENT,
      }];
      break;
    case "SGK_REMINDER":
      list = [{
        recipient: ctx.student,
        title: "SGK işe giriş hatırlatması",
        body: `Stajın ${formatDay(ctx.internship.startDate)} tarihinde başlıyor (${ctx.internship.companyName ?? "firma"}). e-Devlet'ten 4A SGK işe giriş kaydının yapıldığını kontrol et.`,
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
  cevaplandi: "Sorduğun soru cevaplandı",
  dogrulandi: "Chatbot'un cevabı doğrulandı",
  duzeltildi: "Chatbot'un cevabı düzeltildi",
};

const CHAT_LEADS: Record<ChatReviewResult, string> = {
  cevaplandi: "Staj komisyonu sorduğun soruyu cevapladı.",
  dogrulandi: "Staj komisyonu chatbot'un sorduğun soruya verdiği cevabı inceledi ve doğru buldu.",
  duzeltildi: "Staj komisyonu chatbot'un sorduğun soruya verdiği cevabı inceledi ve düzeltti; doğru cevap aşağıda.",
};

export function chatAnsweredMessage(ctx: ChatAnsweredContext): { title: string; body: string } {
  const result = ctx.result ?? "cevaplandi";
  const answer = ctx.answer?.trim();
  return {
    title: CHAT_TITLES[result],
    body: `${CHAT_LEADS[result]}\nSoru: "${ctx.question}"${answer ? `\nCevap: ${answer}` : ""}`,
  };
}
