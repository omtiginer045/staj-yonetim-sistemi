// Prisma istemcisi (tek örnek). Bağlantı PostgreSQL sürücü bağdaştırıcısıyla (Prisma 7).
// İstemci ilk kullanımda kurulur: build sırasında (ör. Vercel'de DATABASE_URL henüz yokken) içe aktarmak hata vermez.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";

export function createPrismaClient(connectionString = process.env.DATABASE_URL): PrismaClient {
  if (!connectionString) throw new Error("DATABASE_URL tanımlı değil (.env.local ya da ortam değişkenleri).");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// Geliştirmede sıcak yeniden yükleme her seferinde yeni bağlantı havuzu açmasın.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function client(): PrismaClient {
  if (!globalForPrisma.prisma) globalForPrisma.prisma = createPrismaClient();
  return globalForPrisma.prisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const instance = client();
    const value = Reflect.get(instance, property, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
