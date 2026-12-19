// Prisma 7 yapılandırması. Bağlantı adresi ortamdan gelir (yerelde .env.local; yayında Vercel ortam değişkenleri).
import { defineConfig } from "prisma/config";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file); // dotenv gerektirmez (Node 20.12+); tanımlı değişkenlerin üstüne yazmaz
  } catch {
    // dosya yoksa ortam değişkenleri kullanılır
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node --env-file-if-exists=.env.local --experimental-strip-types --no-warnings=ExperimentalWarning prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
