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

/** Her durumda öğrencinin sıradaki işi (chatbot GR-67 ve durum çizelgesi). */
export const STATUS_HINTS: Record<string, string> = {
  DRAFT: "Başvurun taslak; evraklarını yükleyip gönder.",
  AI_CHECK: "EK-1 formun yapay zekâ ile denetleniyor; sonuç gelince bildirim alacaksın.",
  NEEDS_FIX: "Düzeltilmesi gereken maddeler var; başvuru sayfandan düzeltip yeniden gönder.",
  COMMISSION_REVIEW: "Başvurun komisyon onayı bekliyor.",
  SENT_TO_OFFICE: "Başvurun staj bürosuna gönderildi. Staj başlangıcından 3 gün önce e-Devlet'ten SGK işe giriş kaydını kontrol et.",
  SGK_CHECK: "e-Devlet'ten 4A SGK işe giriş kaydını kontrol edip başvuru sayfanda işaretle.",
  IN_INTERNSHIP: "Stajın sürüyor; staj defterini düzenli doldur.",
  LOGBOOK_PENDING: "Staj defterini ve video bağlantını yüklemen bekleniyor.",
  LOGBOOK_REVIEW: "Defterin komisyon incelemesinde.",
  RECORD_PENDING: "Defterin kabul edildi; sicil fişinin işlenmesi bekleniyor.",
  APPROVED: "Stajın onaylandı; danışmanına aktarılması bekleniyor.",
  TRANSFERRED: "Staj komisyonu tamamladı, danışmanının not girişi bekleniyor.",
};
