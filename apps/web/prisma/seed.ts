// İlk veri: birimler, ayarlar, kontrol maddeleri, akademik takvim, ilk komisyon hesabı ve demo verisi.
// Ortam değişkenleri .env.local'den Node bayrağıyla (--env-file-if-exists) yüklenir; yayında ortamdan gelir.
// Çalıştırma: npm run db:seed (tekrar çalıştırılabilir; var olan kayıtlar güncellenir, demo verisi yeniden kurulur).
import { readFileSync } from "node:fs";
import { createPrismaClient } from "../src/lib/db.ts";
import { expiresAt, hashToken, newToken, tokenLink } from "../src/lib/token.ts";
import { clearDemo, DEMO_UNIT, seedDemo } from "./demo-verisi.ts";

const prisma = createPrismaClient();
const MAIN_UNIT = { shortName: "BIL", name: "Bilgisayar Mühendisliği" };
const RULESET_VERSION = "1";

// CLAUDE.md "Aktif maddeler". 23 ve 24 kaldırıldı; numaralar korunur.
const CHECK_ITEMS: [number, string, "RULE" | "MODEL" | "MODEL_PDF"][] = [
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
];

// Kodda sabit yazılmayan kurallar (CLAUDE.md "Diğer kurallar"); birim bazında.
const SETTINGS: Record<string, unknown> = {
  "basvuru.yaz": { start: "06-01", end: "07-15" },
  "basvuru.donem_ici_son_gun": 10,
  "staj.yaz_is_gunu": 20,
  "basvuru.teslim_en_az_gun": 20,
  "staj_burosu.eposta": null, // komisyon ayarlardan girer (GR-24)
  "kvkk.metin_surumu": "1",
};

type Range = { start: string; end: string } | null;
type CalendarJson = {
  academic_years: {
    name: string;
    spring_final_exams: Range;
    spring_makeup_exams: Range;
    summer_school: Range;
    summer_school_exams: Range;
    next_fall_start: string | null;
  }[];
  holidays: { name: string; start: string; end: string; half_day: boolean }[];
};

const day = (iso: string | null | undefined) => (iso ? new Date(`${iso}T00:00:00Z`) : null);

async function seedCalendar() {
  const data = JSON.parse(readFileSync(new URL("../../../data/akademik_takvim.json", import.meta.url), "utf8")) as CalendarJson;
  for (const y of data.academic_years) {
    const fields = {
      springFinalStart: day(y.spring_final_exams?.start), springFinalEnd: day(y.spring_final_exams?.end),
      springMakeupStart: day(y.spring_makeup_exams?.start), springMakeupEnd: day(y.spring_makeup_exams?.end),
      summerSchoolStart: day(y.summer_school?.start), summerSchoolEnd: day(y.summer_school?.end),
      summerSchoolExamsStart: day(y.summer_school_exams?.start), summerSchoolExamsEnd: day(y.summer_school_exams?.end),
      nextFallStart: day(y.next_fall_start),
    };
    await prisma.academicYear.upsert({ where: { name: y.name }, update: fields, create: { name: y.name, ...fields } });
  }
  for (const h of data.holidays) {
    const start = day(h.start)!;
    await prisma.holiday.upsert({
      where: { name_start: { name: h.name, start } },
      update: { end: day(h.end)!, halfDay: h.half_day },
      create: { name: h.name, start, end: day(h.end)!, halfDay: h.half_day },
    });
  }
  return { years: data.academic_years.length, holidays: data.holidays.length };
}

async function seedAdmin(unitId: string) {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) return "SEED_ADMIN_EMAIL tanımlı değil; ilk komisyon hesabı oluşturulmadı.";
  const name = process.env.SEED_ADMIN_NAME?.trim() || "Staj Komisyonu";
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { unitId, role: "COMMISSION", name, email, emailVerifiedAt: new Date() },
  });
  if (user.passwordHash) return `İlk komisyon hesabı (${email}) zaten şifreli; değiştirilmedi.`;
  const token = newToken();
  await prisma.verificationToken.updateMany({ where: { userId: user.id, purpose: "SET_PASSWORD", usedAt: null }, data: { usedAt: new Date() } });
  await prisma.verificationToken.create({
    data: { userId: user.id, purpose: "SET_PASSWORD", tokenHash: hashToken(token), expiresAt: expiresAt("SET_PASSWORD") },
  });
  const url = process.env.APP_URL ?? "http://localhost:3000";
  return `İlk komisyon hesabı: ${email}. Şifre belirleme bağlantısı (48 saat):\n  ${tokenLink(url, "/sifre-belirle", token)}`;
}

async function main() {
  const main = await prisma.unit.upsert({
    where: { shortName: MAIN_UNIT.shortName },
    update: { name: MAIN_UNIT.name },
    create: MAIN_UNIT,
  });
  for (const [number, title, decisionType] of CHECK_ITEMS) {
    await prisma.checkItem.upsert({
      where: { number_rulesetVersion: { number, rulesetVersion: RULESET_VERSION } },
      update: { title, decisionType },
      create: { number, title, decisionType, rulesetVersion: RULESET_VERSION },
    });
  }
  const calendar = await seedCalendar();
  await clearDemo(prisma);
  await seedDemo(prisma);
  const demo = await prisma.unit.findUniqueOrThrow({ where: { shortName: DEMO_UNIT.shortName } });
  for (const unitId of [main.id, demo.id]) {
    for (const [key, value] of Object.entries(SETTINGS)) {
      await prisma.setting.upsert({
        where: { unitId_key: { unitId, key } },
        update: {},
        create: { unitId, key, value: value as never },
      });
    }
  }
  const admin = await seedAdmin(main.id);
  console.log(`Birimler: ${MAIN_UNIT.shortName}, ${DEMO_UNIT.shortName} · kontrol maddesi: ${CHECK_ITEMS.length}`
    + ` · akademik yıl: ${calendar.years} · tatil: ${calendar.holidays}`);
  console.log(admin);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
