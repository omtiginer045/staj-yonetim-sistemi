// İlk veri: birimler, ayarlar, kontrol maddeleri, akademik takvim, ilk komisyon hesabı ve demo verisi.
// Ortam değişkenleri .env.local'den Node bayrağıyla (--env-file-if-exists) yüklenir; yayında ortamdan gelir.
// Çalıştırma: npm run db:seed (tekrar çalıştırılabilir; var olan kayıtlar güncellenir, demo verisi yeniden kurulur).
import { createPrismaClient } from "../src/lib/db.ts";
import { expiresAt, hashToken, newToken, tokenLink } from "../src/lib/token.ts";
import { seedSettings } from "./ayarlar.ts";
import { seedInfoCenter } from "./bilgi-merkezi-verisi.ts";
import { clearDemo, DEMO_UNIT, seedDemo } from "./demo-verisi.ts";
import { seedCalendar } from "./takvim-verisi.ts";
import { seedKnowledge } from "./kaynak-verisi.ts";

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
  await clearDemo(prisma);
  await seedDemo(prisma);
  await seedSettings(prisma, main.id, { reset: false });
  const calendar = await seedCalendar(prisma, main.id, { reset: false });
  const info = await seedInfoCenter(prisma, main.id);
  const knowledge = await seedKnowledge(prisma, main.id);
  const admin = await seedAdmin(main.id);
  console.log(`Birimler: ${MAIN_UNIT.shortName}, ${DEMO_UNIT.shortName} · kontrol maddesi: ${CHECK_ITEMS.length}`
    + ` · takvim: ${calendar ? `${calendar.years} yıl, ${calendar.holidays} tatil yazıldı` : "var olan takvim korundu"}`
    + ` · bilgi merkezi: ${info.steps ? `${info.steps} adım, ${info.documents} evrak yazıldı` : "var olan içerik korundu"}`
    + ` · chatbot kaynağı: ${knowledge} parça`);
  console.log(admin);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
