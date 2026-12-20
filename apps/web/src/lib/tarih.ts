// Zaman damgalarının (oluşturma, güncelleme anı) gösterimi. Yalnızca gün tutan @db.Date alanları için
// components/ui içindeki formatDate (UTC) kullanılır; anlar ise Türkiye saatine göre güne çevrilir.
export function formatInstant(value: Date): string {
  return value.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" });
}

/** Bugünün tarihi Türkiye saatine göre (YYYY-MM-DD): başvuru dönemleri bu güne göre denetlenir. */
export function todayIsoInTurkey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(now);
}

/** Tarih ve saat, Türkiye saatine göre (ör. "20.12.2026 14:05"). Zaman çizelgesi ve bildirimler. */
export function formatDateTime(value: Date): string {
  return value.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
