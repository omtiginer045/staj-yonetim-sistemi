// Chatbot'un kaynak parçaları (GR-61): veritabanından okunan içerik → modele gönderilen parçalar. Saf ve testli;
// veritabanı okuması veri.ts'te. Bilgi Merkezi, takvim ve ayarlar her soruda canlı okunur (komisyonun düzenlemesi
// hemen yansır); yönerge ve el kitabı knowledge_chunks'tan; komisyonun doğruladığı cevaplar chat_questions'tan.
import { periodText } from "../bilgi-merkezi.ts";

export type SourceLabel = "Sistem kuralları" | "Bilgi Merkezi" | "Akademik takvim" | "Komisyonun cevabı" | "Komisyon sayfası" | "El kitabı" | "Yönerge";

export type Chunk = {
  id: string;
  source: SourceLabel;
  title: string;
  text: string;
  /** Öğrenciye gösterilen kaynak bağlantısı (Bilgi Merkezi bölümü ya da PDF sayfası). */
  href: string | null;
};

const dmy = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const range = (start: string | null, end: string | null) => (start && end ? (start === end ? dmy(start) : `${dmy(start)} – ${dmy(end)}`) : null);

// ── Sistem kuralları (ayarlar; denetim kuralları madde 21 ve 26) ──────────────────────────────────────────

export type RuleSettings = {
  summer: { start: string; end: string };
  termLastDay: number;
  workdays: number;
  minDaysBefore: number;
  /** Komisyonun girdiği son teslim günü (isteğe bağlı). */
  logbookDeadline?: string | null;
};

/** Kaynaklar çeliştiğinde öncelikli parça (CLAUDE.md: denetim kuralları kazanır; talimat da bu sırayı söyler). */
export function rulesChunk(s: RuleSettings): Chunk {
  return {
    id: "kurallar",
    source: "Sistem kuralları",
    title: "Başvuru dönemleri, staj süresi ve teslim",
    href: "/bilgi-merkezi#duyurular",
    text: [
      `Yaz stajı başvuru dönemi: ${periodText(s.summer)} (her yıl).`,
      `Dönem içi staj başvurusu her ayın ${s.termLastDay}. gününe kadar yapılır (${s.termLastDay}. gün dahil).`,
      `Yaz stajı tam ${s.workdays} iş günüdür; eksik de fazla da kabul edilmez (EK-1 denetim kuralları madde 26).`,
      "İş günü sayılırken pazar ve resmî/dinî bayramlar sayılmaz; cumartesi yalnızca EK-1'de cumartesi çalışma Evet işaretliyse sayılır; 28 Ekim yarım gündür.",
      "Yaz stajı bahar dönemi bütünleme sınavları bittikten sonra başlar ve sonraki güz yarıyılı başlamadan biter (madde 26).",
      `Başvuru, staj başlangıcından en az ${s.minDaysBefore} gün önce yapılır: EK-1 bu sisteme en geç o gün yüklenmelidir; başka kaynaklarda yazan farklı süreler (ör. 10 ya da 15 gün) bu sistemde geçerli değildir. Formdaki firma onay tarihi yükleme tarihinden sonra olamaz (madde 21).`,
      "Başvuru bu sistemden yapılır: EK-1 yüklenir, yapay zekâ formu denetler, hata yoksa başvuru komisyon onayına gider; hatalı madde varsa öğrenciye hangi madde ve neden gösterilir.",
      s.logbookDeadline ? `Staj defteri ve sicil fişinin son teslim tarihi: ${dmy(s.logbookDeadline)}.` : "",
    ].filter(Boolean).join("\n"),
  };
}

// ── Bilgi Merkezi ────────────────────────────────────────────────────────────────────────────────────

export type StepInput = { number: number; tag: string; title: string; description: string; actions: string[]; warnings: string[] };

export function stepChunks(steps: StepInput[]): Chunk[] {
  return steps.map((s) => ({
    id: `adim-${s.number}`,
    source: "Bilgi Merkezi",
    title: `${s.number}. adım (${s.tag}): ${s.title}`,
    href: `/bilgi-merkezi#adim-${s.number}`,
    text: [
      s.description,
      s.actions.length ? `Yapılacaklar: ${s.actions.join(" · ")}` : "",
      s.warnings.length ? `Uyarılar: ${s.warnings.join(" · ")}` : "",
    ].filter(Boolean).join("\n"),
  }));
}

export type DocumentInput = {
  shortName: string; title: string; formCode: string | null; version: string | null; url: string; kinds: string[]; paidOnly: boolean;
};

const KIND_NAMES: Record<string, string> = { SUMMER: "yaz", TERM: "dönem içi" };

export function documentsChunk(docs: DocumentInput[]): Chunk | null {
  if (!docs.length) return null;
  return {
    id: "evraklar",
    source: "Bilgi Merkezi",
    title: "Staj evrakları",
    href: "/bilgi-merkezi#evraklar",
    text: docs.map((d) => {
      const code = [d.formCode, d.version].filter(Boolean).join(", ");
      const kinds = d.kinds.map((k) => KIND_NAMES[k] ?? k).join(" ve ");
      return `- ${d.shortName}: ${d.title}${code ? ` (${code})` : ""}; ${kinds} stajı${d.paidOnly ? ", yalnızca ücretli staj" : ""}; indirme: ${d.url}`;
    }).join("\n"),
  };
}

export function announcementChunks(items: { id: string; title: string; body: string }[]): Chunk[] {
  return items.map((a) => ({ id: `duyuru-${a.id}`, source: "Bilgi Merkezi", title: `Duyuru: ${a.title}`, text: a.body, href: "/bilgi-merkezi#duyurular" }));
}

// ── Akademik takvim ve tatiller (GR-62) ──────────────────────────────────────────────────────────────

export type YearInput = {
  name: string;
  springFinalStart: string | null; springFinalEnd: string | null;
  springMakeupStart: string | null; springMakeupEnd: string | null;
  summerSchoolStart: string | null; summerSchoolEnd: string | null;
  summerSchoolExamsStart: string | null; summerSchoolExamsEnd: string | null;
  nextFallStart: string | null;
};

export type HolidayInput = { name: string; start: string; end: string; halfDay: boolean };

export function calendarChunks(years: YearInput[], holidays: HolidayInput[]): Chunk[] {
  const list: Chunk[] = [{
    id: "takvim-yillar",
    source: "Akademik takvim",
    title: "Sistemdeki akademik takvimler",
    href: "/bilgi-merkezi#hesaplayici",
    text: years.length
      ? `Sistemde şu akademik yılların takvimi var: ${years.map((y) => y.name).join(", ")}. Bu listede olmayan yılların takvimi henüz girilmedi; o yıllar için tarih bilinmiyor.`
      : "Sistemde henüz akademik takvim yok.",
  }];
  for (const y of years) {
    const parts = [
      ["bahar yarıyılı sonu sınavları", range(y.springFinalStart, y.springFinalEnd)],
      ["bahar bütünleme sınavları", range(y.springMakeupStart, y.springMakeupEnd)],
      ["yaz okulu", range(y.summerSchoolStart, y.summerSchoolEnd)],
      ["yaz okulu sınavları", range(y.summerSchoolExamsStart, y.summerSchoolExamsEnd)],
    ].filter((p): p is [string, string] => p[1] !== null).map(([label, value]) => `${label}: ${value}`);
    // Güz başlangıcı bir önceki yılın kaydında durur ("sonraki güz"). "2026 güz yarıyılı" sorusu 2026-27 parçasında
    // arandığı için tarih, yıl açıkça yazılarak iki parçaya da konur.
    const first = Number(y.name.slice(0, 4));
    const own = years.find((other) => Number(other.name.slice(0, 4)) === first - 1)?.nextFallStart;
    if (own) parts.unshift(`${first} güz yarıyılının başlangıcı: ${dmy(own)}`);
    const next = `${first + 1} güz yarıyılının başlangıcı`;
    parts.push(y.nextFallStart ? `${next}: ${dmy(y.nextFallStart)}` : `${next} henüz yayımlanmadı`);
    list.push({
      id: `takvim-${y.name}`,
      source: "Akademik takvim",
      title: `${y.name} akademik yılı`,
      href: "/bilgi-merkezi#hesaplayici",
      text: `${y.name} akademik yılı: ${parts.join("; ")}.`,
    });
  }
  if (holidays.length) {
    list.push({
      id: "tatiller",
      source: "Akademik takvim",
      title: "Resmî ve dinî bayramlar",
      href: "/bilgi-merkezi#hesaplayici",
      text: "Staj iş gününden sayılmayan bayramlar (liste yalnızca yaz stajı dönemine düşen bayramları içerir):\n"
        + holidays.map((h) => `- ${h.name}: ${range(h.start, h.end)}${h.halfDay ? " (yarım gün)" : ""}`).join("\n"),
    });
  }
  return list;
}

// ── Yönerge, el kitabı ve komisyon sayfası (knowledge_chunks) ────────────────────────────────────────

export type KnowledgeInput = { source: "YONERGE" | "EL_KITABI" | "KOMISYON_SAYFASI"; title: string; page: number | null; text: string; sortOrder: number };

type KnowledgeUrls = { yonerge: string | null; elKitabi: string | null; komisyonSayfasi: string | null };

const KNOWLEDGE: Record<KnowledgeInput["source"], { prefix: string; label: SourceLabel; url: keyof KnowledgeUrls }> = {
  YONERGE: { prefix: "yonerge", label: "Yönerge", url: "yonerge" },
  EL_KITABI: { prefix: "el-kitabi", label: "El kitabı", url: "elKitabi" },
  KOMISYON_SAYFASI: { prefix: "komisyon-sayfasi", label: "Komisyon sayfası", url: "komisyonSayfasi" },
};

const knowledgeId = (r: KnowledgeInput) => `${KNOWLEDGE[r.source].prefix}-${r.sortOrder}`;

/** Kaynak adresleri ayarlarda (kaynak.*); sayfa varsa PDF'in o sayfasına bağlanır. */
export function knowledgeChunks(rows: KnowledgeInput[], urls: KnowledgeUrls): Chunk[] {
  return rows.map((r) => {
    const { label, url: key } = KNOWLEDGE[r.source];
    const url = urls[key];
    return {
      id: knowledgeId(r),
      source: label,
      title: r.page ? `${r.title} (s. ${r.page})` : r.title,
      text: r.text,
      href: url ? (r.page ? `${url}#page=${r.page}` : url) : null,
    };
  });
}

/** GR-09: komisyon sayfasının soru başlıklı parçaları Bilgi Merkezi'nin "Sık sorulan sorular" bölümünde de görünür. */
export function faqItems(rows: KnowledgeInput[]): { id: string; question: string; answer: string }[] {
  return rows
    .filter((r) => r.source === "KOMISYON_SAYFASI" && r.title.endsWith("?"))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((r) => ({ id: knowledgeId(r), question: r.title, answer: r.text }));
}

// ── Komisyonun doğruladığı cevaplar (GR-66) ──────────────────────────────────────────────────────────

export function verifiedChunks(rows: { id: string; question: string; answer: string }[]): Chunk[] {
  return rows.map((r) => ({ id: `cevap-${r.id}`, source: "Komisyonun cevabı", title: r.question, text: r.answer, href: "/bilgi-merkezi#sss" }));
}

/** Öğrenciye gösterilen kısa kaynak adı: "Bilgi Merkezi · 5. adım (…)". */
export function sourceLabel(chunk: Chunk): string {
  return chunk.source === "Komisyonun cevabı" ? "Komisyonun cevabı" : `${chunk.source} · ${chunk.title}`;
}

