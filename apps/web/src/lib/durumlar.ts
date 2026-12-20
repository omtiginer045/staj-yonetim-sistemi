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
