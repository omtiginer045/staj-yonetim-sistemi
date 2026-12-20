// Türkçe metin yardımcıları (saf): karşılaştırma için katlama ve kök. Öğrenciler soruyu Türkçe karaktersiz de
// yazabilir ("odeme", "isgunu"); kaynaklar ve soru aynı biçime getirilir.

const FOLD: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

/** Küçük harf (Türkçe kurallarıyla) ve Türkçe karakterler ASCII'ye: "İŞ GÜNÜ" → "is gunu". */
export function fold(text: string): string {
  return text.toLocaleLowerCase("tr-TR").replace(/[çğıöşüâîû]/g, (c) => FOLD[c]);
}

/** Her yerde geçen ya da anlam taşımayan sözcükler (katlanmış). "staj" her parçada geçtiği için ayırt etmez. */
const STOPWORDS = new Set([
  "ve", "ile", "bir", "bu", "su", "o", "icin", "mi", "mu", "ne", "neden", "nasil", "kac", "hangi", "de", "da", "ki",
  "ya", "veya", "ama", "gibi", "daha", "en", "cok", "ben", "benim", "sen", "siz", "sizin", "var", "yok", "mi", "olan",
  "olarak", "olur", "olmali", "gerek", "gerekir", "gerekiyor", "lazim", "acaba", "zaman", "kadar", "sonra", "once",
  "staj", "staji", "stajim", "stajimi", "stajin", "stajda", "stajimin", "staja",
]);

/** Sözcüklerin ilk beş harfi (eklerden kurtulmanın kaba ama bağımlılıksız yolu): "başvurumu" → "basvu". */
export function stems(text: string): Set<string> {
  const out = new Set<string>();
  for (const word of fold(text).match(/[a-z0-9]+/g) ?? []) {
    if (word.length < 3 || STOPWORDS.has(word)) continue;
    out.add(word.slice(0, 5));
  }
  return out;
}
