// Zaman damgalarının (oluşturma, güncelleme anı) gösterimi. Yalnızca gün tutan @db.Date alanları için
// components/ui içindeki formatDate (UTC) kullanılır; anlar ise Türkiye saatine göre güne çevrilir.
export function formatInstant(value: Date): string {
  return value.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" });
}
