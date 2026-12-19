// Staj durumlarının Türkçe adları (CLAUDE.md "Durum akışı"). Arayüz ve saf yardımcılar ortak kullanır.
export const STATUS_NAMES: Record<string, string> = {
  DRAFT: "Taslak",
  AI_CHECK: "Yapay zekâ kontrolü",
  NEEDS_FIX: "Düzeltme bekleniyor",
  COMMISSION_REVIEW: "Komisyon onayı",
  SENT_TO_OFFICE: "Staj bürosuna gönderildi",
  SGK_CHECK: "SGK kontrolü",
  IN_INTERNSHIP: "Stajda",
  LOGBOOK_PENDING: "Defter ve video bekleniyor",
  LOGBOOK_REVIEW: "Defter incelemede",
  RECORD_PENDING: "Sicil fişi bekleniyor",
  APPROVED: "Staj onaylandı",
  TRANSFERRED: "Danışmana aktarıldı",
  GRADE_PENDING: "Danışman notu bekleniyor",
};
