// GR-82: kontrol maddeleri. Saf ve testli. Komisyon maddeyi açar, kapatır, başlığını değiştirir; her yayımlama yeni
// bir kural seti sürümüdür. Kuralın kendisi docs/denetim_kurallari.md'den gelir ve denetim servisindedir.
import type { DecisionType } from "../generated/prisma/enums.ts";

/** Belgenin EK-1 olup olmadığı; denetimin geri kalanı buna bağlı. */
export const LOCKED_ITEM = 0;

export type RuleItem = { number: number; title: string; decisionType: DecisionType; isActive: boolean };

// CLAUDE.md "Aktif maddeler". 23 ve 24 kaldırıldı; numaralar korunur.
export const DEFAULT_CHECK_ITEMS: Omit<RuleItem, "isActive">[] = (
  [
    [0, "Belge EK-1 yaz stajı formu mu", "MODEL"],
    [1, "Öğrenci numarası", "RULE"],
    [2, "Öğrenci ad soyad", "RULE"],
    [3, "TC kimlik numarası", "RULE"],
    [4, "Öğrenci e-posta ve telefonu", "RULE"],
    [5, "Firma adı", "RULE"],
    [6, "Faaliyet alanı", "RULE"],
    [7, "Firma telefonu", "RULE"],
    [8, "Firma e-postası", "RULE"],
    [9, "Çalışan sayısı", "MODEL"],
    [10, "Mühendis sayısı ve alanı", "MODEL"],
    [11, "Yurt dışı stajı (E/H)", "RULE"],
    [12, "Başlama ve bitiş tarihleri", "RULE"],
    [13, "Cumartesi çalışma (E/H)", "RULE"],
    [14, "Ücret (E/H)", "RULE"],
    [15, "Yetkili ad soyad", "RULE"],
    [16, "Yetkili görev unvanı", "RULE"],
    [17, "Yetkili e-postası", "RULE"],
    [18, "Yetkili telefonu", "RULE"],
    [19, "Kaşe: var, ıslak, resim olarak yapıştırılmamış", "MODEL_PDF"],
    [20, "Yetkili imzası: var, ıslak, yapıştırılmamış", "MODEL_PDF"],
    [21, "Onay tarihi ve teslim", "RULE"],
    [22, "Öğrenci imzası: var, ıslak, yapıştırılmamış", "MODEL_PDF"],
    [25, "Form başlık kutusu", "MODEL"],
    [26, "Staj tarihleri uygun mu (20 iş günü, takvim)", "RULE"],
] as [number, string, DecisionType][]
).map(([number, title, decisionType]) => ({ number, title, decisionType }));

export function planRuleset(current: RuleItem[], active: Set<number>, titles: Map<number, string>): { ok: true; items: RuleItem[]; changes: string[] } | { ok: false; message: string } {
  if (!active.has(LOCKED_ITEM)) return { ok: false, message: "Madde 0 kapatılamaz; belgenin EK-1 olup olmadığı bilinmeden diğer maddelere bakılamaz." };
  const changes: string[] = [];
  const items: RuleItem[] = [];
  for (const old of current) {
    const title = (titles.get(old.number) ?? old.title).trim();
    if (!title || title.length > 120) return { ok: false, message: `Madde ${old.number} için 1–120 karakterlik bir başlık yaz.` };
    const isActive = active.has(old.number);
    if (title !== old.title) changes.push(`Madde ${old.number} başlığı: ${old.title} → ${title}`);
    if (isActive !== old.isActive) changes.push(`Madde ${old.number} ${isActive ? "açıldı" : "kapatıldı"}: ${title}`);
    items.push({ ...old, title, isActive });
  }
  return changes.length ? { ok: true, items, changes } : { ok: false, message: "Değişiklik yok." };
}

export function nextRulesetVersion(versions: string[]): string {
  return String(Math.max(0, ...versions.map(Number).filter(Number.isFinite)) + 1);
}

/** Servisin gerekçesi "Madde 5, firma adı: …" diye başlar; komisyon başlığı değiştirdiyse onun başlığı yazılır. */
export function withTitle(reason: string, item: { number: number; title: string }): string {
  if (DEFAULT_CHECK_ITEMS.some((d) => d.number === item.number && d.title === item.title)) return reason;
  const prefix = reason.match(new RegExp(`^Madde ${item.number}, [^:]+:`))?.[0];
  return prefix ? `Madde ${item.number}, ${item.title.split(":")[0].trim()}:${reason.slice(prefix.length)}` : reason;
}
