// Yerel geliştirme: günlük cronu elle çalıştırır (Vercel cronu yalnızca yayında çalışır). Web sunucusu açık olmalı.
//   npm run cron:gunluk
export {};

const secret = process.env.CRON_SECRET;
if (!secret) throw new Error("CRON_SECRET tanımlı olmalı (.env.local).");
const base = (process.env.CRON_URL ?? "http://localhost:3000").replace(/\/$/, "");
const response = await fetch(`${base}/api/cron/gunluk`, { headers: { Authorization: `Bearer ${secret}` } });
console.log(response.status, await response.text());
