// Chatbot değerlendirmesi (kabul kriteri 6): test-data/sohbet/sorular.csv'deki sahte soruları demo biriminin kaynaklarıyla
// sorar, sonucu (kodun kararı) beklenen türle karşılaştırır ve raporu docs/raporlar/degerlendirme/'ye yazar.
// Yalnızca yerelde çalışır (test-data yayında yok). Her soru bir model isteğidir: gereksiz yere çalıştırmayın.
//   npm run sohbet:degerlendir             (bütün sorular)
//   npm run sohbet:degerlendir -- --soru 13 (tek soru; rapor yazılmaz)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createPrismaClient } from "../src/lib/db.ts";
import { fold } from "../src/lib/sohbet/metin.ts";
import { runChat, type ChatRun } from "../src/lib/sohbet/sor.ts";
import { todayIsoInTurkey } from "../src/lib/tarih.ts";

const root = new URL("../../../", import.meta.url);
const EXPECTED: Record<string, string> = {
  cevap: "ANSWERED", konu_disi: "OFF_TOPIC", bilinmiyor: "UNKNOWN", tarih_hesabi: "CALCULATION", basvuru_durumu: "STATUS",
};

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

/** Gemini ücretsiz katmanında dakikada 15 istek sınırı var: sorular en az bu aralıkla sorulur (429 sonucu bozmasın). */
const MIN_INTERVAL_MS = 4_300;

type Result = { no: number; soru: string; beklenen: string; sonuc: string; tur_dogru: boolean; icerik_dogru: boolean | null; sure_ms: number; cevap: string; not: string | null; kaynaklar: string[] };

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes("--soru") ? Number(args[args.indexOf("--soru") + 1]) : null;
  const questions = parseCsv(readFileSync(new URL("test-data/sohbet/sorular.csv", root), "utf8"))
    .filter((q) => only === null || Number(q.no) === only);
  const prisma = createPrismaClient();
  const student = await prisma.user.findUnique({ where: { email: "demo-ogrenci@example.com" }, select: { id: true, unitId: true, role: true } });
  await prisma.$disconnect();
  if (!student) throw new Error("Demo öğrencisi yok: önce npm run db:seed.");

  const results: Result[] = [];
  let model: ChatRun | null = null;
  for (const q of questions) {
    const started = Date.now();
    const run = await runChat({ user: student, question: q.soru, useHistory: false });
    if (run.provider) model = run;
    const expected = EXPECTED[q.beklenen];
    const alternatives = q.icermeli ? q.icermeli.split("|").map((a) => fold(a.trim())) : [];
    const contentOk = alternatives.length ? alternatives.some((a) => fold(run.answer).includes(a)) : null;
    results.push({
      no: Number(q.no), soru: q.soru, beklenen: expected, sonuc: run.outcome, tur_dogru: run.outcome === expected,
      icerik_dogru: run.outcome === expected ? contentOk : null, sure_ms: run.durationMs, cevap: run.answer, not: run.note,
      kaynaklar: run.sources.map((s) => s.label),
    });
    console.log(`${q.no}. ${run.outcome === expected ? "✓" : "✗"} ${run.outcome} (beklenen ${expected}) ${(run.durationMs / 1000).toFixed(1)} sn  ${q.soru}`);
    if (q !== questions.at(-1)) await new Promise((resolve) => setTimeout(resolve, Math.max(0, MIN_INTERVAL_MS - (Date.now() - started))));
  }
  if (only !== null || !model) return;

  const by = (kind: string) => results.filter((r) => r.beklenen === kind);
  const kinds = Object.values(EXPECTED);
  const summary = kinds.map((k) => ({ tur: k, toplam: by(k).length, dogru: by(k).filter((r) => r.tur_dogru).length }));
  const durations = results.map((r) => r.sure_ms).sort((a, b) => a - b);
  const date = todayIsoInTurkey();
  const name = `${date}-${model.provider}-${model.model}-sohbet`;
  const dir = new URL("docs/raporlar/degerlendirme/", root);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL(`${name}.json`, dir), JSON.stringify({ tarih: date, saglayici: model.provider, model: model.model, istem_surumu: model.promptVersion, ozet: summary, sonuclar: results }, null, 2) + "\n");

  const ok = results.filter((r) => r.tur_dogru).length;
  const lines = [
    `# Chatbot değerlendirmesi: ${model.provider} · ${model.model}`,
    "",
    `Tarih: ${date} · Talimat sürümü: ${model.promptVersion} · Soru seti: \`test-data/sohbet/sorular.csv\` (${results.length} sahte soru) · Komut: \`npm run sohbet:degerlendir\``,
    "",
    "Sonuç, kodun kararıdır (model okur, kod karar verir: tarih denetimi, kaynak denetimi, tarih hesabı, başvuru durumu). Kaynaklar demo biriminin içeriğidir.",
    "",
    `**Tür doğruluğu: ${ok}/${results.length}** · Süre: ortanca ${(durations[Math.floor(durations.length / 2)] / 1000).toFixed(1)} sn, en uzun ${(durations.at(-1)! / 1000).toFixed(1)} sn`,
    "",
    "| Beklenen | Doğru |",
    "|---|---|",
    ...summary.map((s) => `| ${s.tur} | ${s.dogru}/${s.toplam} |`),
    "",
    "Kabul kriteri 6: konu dışı soruların reddi (OFF_TOPIC), takvimde olmayan tarihin uydurulmaması (UNKNOWN) ve cevaplanamayan sorunun komisyona iletilmesi (UNKNOWN öğrenci sorusunda CHAT_UNANSWERED üretir).",
    "",
    "| No | Soru | Beklenen | Sonuç | İçerik | Süre | Cevap |",
    "|---|---|---|---|---|---|---|",
    ...results.map((r) => `| ${r.no} | ${r.soru} | ${r.beklenen} | ${r.tur_dogru ? "✓" : "✗"} ${r.sonuc} | ${r.icerik_dogru === null ? "—" : r.icerik_dogru ? "✓" : "✗"} | ${(r.sure_ms / 1000).toFixed(1)} sn | ${(r.not ? `[${r.not}] ` : "") + r.cevap.replace(/\n/g, " ").replace(/\|/g, "\\|").slice(0, 220)} |`),
    "",
  ];
  writeFileSync(new URL(`${name}.md`, dir), lines.join("\n"));
  console.log(`\nTür doğruluğu ${ok}/${results.length}. Rapor: docs/raporlar/degerlendirme/${name}.md`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
