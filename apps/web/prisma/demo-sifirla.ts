// Demo biriminin verisini silip yeniden kurar: npm run demo:reset
import { createPrismaClient } from "../src/lib/db.ts";
import { clearDemo, seedDemo } from "./demo-verisi.ts";

const prisma = createPrismaClient();
clearDemo(prisma)
  .then(() => seedDemo(prisma))
  .then(() => console.log("Demo verisi sıfırlandı."))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
