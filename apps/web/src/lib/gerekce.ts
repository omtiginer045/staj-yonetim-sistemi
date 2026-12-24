// Denetim servisinin gerekçesi "Madde 7, firma telefonu: açıklama" biçimindedir. Ekranda madde numarası, konu ve
// açıklama ayrı gösterilir; biçim beklenenden farklıysa metin olduğu gibi kalır. Saf, testli.
const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase("tr-TR") + text.slice(1);

export function splitReason(item: number, reason: string): { title: string; text: string } {
  const match = /^Madde (\d+), ([^:]+): ([\s\S]+)$/.exec(reason.trim());
  if (!match || Number(match[1]) !== item) return { title: `Madde ${item}`, text: reason };
  return { title: capitalize(match[2]), text: capitalize(match[3]) };
}
