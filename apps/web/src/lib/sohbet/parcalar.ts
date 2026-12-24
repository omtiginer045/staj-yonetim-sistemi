// Chatbot'un kaynak parçaları (GR-61): veritabanından okunan içerik → modele gönderilen parçalar. Saf ve testli;
// veritabanı okuması veri.ts'te. Bilgi Merkezi, takvim ve ayarlar her soruda canlı okunur (komisyonun düzenlemesi
// hemen yansır); yönerge ve el kitabı knowledge_chunks'tan; komisyonun doğruladığı cevaplar chat_questions'tan.
import { periodText } from "../bilgi-merkezi.ts";

export type SourceLabel = "Sistem kuralları" | "Bilgi Merkezi" | "Akademik takvim" | "Komisyonun cevabı" | "El kitabı" | "Yönerge";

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
      `EK-1 bu sisteme staj başlangıcından en az ${s.minDaysBefore} gün önce yüklenmelidir; formdaki firma onay tarihi yükleme tarihinden sonra olamaz (madde 21).`,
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
    parts.push(y.nextFallStart ? `sonraki güz yarıyılının başlangıcı: ${dmy(y.nextFallStart)}` : "sonraki güz yarıyılının başlangıcı henüz yayımlanmadı");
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

// ── Yönerge ve el kitabı (knowledge_chunks) ──────────────────────────────────────────────────────────

export type KnowledgeInput = { source: "YONERGE" | "EL_KITABI"; title: string; page: number | null; text: string; sortOrder: number };

/** Kaynak adresleri ayarlarda (kaynak.yonerge, kaynak.el_kitabi); sayfa varsa PDF'in o sayfasına bağlanır. */
export function knowledgeChunks(rows: KnowledgeInput[], urls: { yonerge: string | null; elKitabi: string | null }): Chunk[] {
  return rows.map((r) => {
    const yonerge = r.source === "YONERGE";
    const url = yonerge ? urls.yonerge : urls.elKitabi;
    return {
      id: `${yonerge ? "yonerge" : "el-kitabi"}-${r.sortOrder}`,
      source: yonerge ? "Yönerge" : "El kitabı",
      title: r.page ? `${r.title} (s. ${r.page})` : r.title,
      text: r.text,
      href: url ? (r.page ? `${url}#page=${r.page}` : url) : null,
    };
  });
}

// ── Komisyonun doğruladığı cevaplar (GR-66) ──────────────────────────────────────────────────────────

export function verifiedChunks(rows: { id: string; question: string; answer: string }[]): Chunk[] {
  return rows.map((r) => ({ id: `cevap-${r.id}`, source: "Komisyonun cevabı", title: r.question, text: r.answer, href: "/bilgi-merkezi#sss" }));
}

/** Öğrenciye gösterilen kısa kaynak adı: "Bilgi Merkezi · 5. adım (…)". */
export function sourceLabel(chunk: Chunk): string {
  return chunk.source === "Komisyonun cevabı" ? "Komisyonun cevabı" : `${chunk.source} · ${chunk.title}`;
}

