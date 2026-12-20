// Günlük cron (rapor 11, karar 8): Vercel her gün 03:00 UTC'de (06:00 TR) çağırır ve isteğe
// "Authorization: Bearer <CRON_SECRET>" başlığını ekler. Yerelde `npm run cron:gunluk` çağırır.
// İşler: SGK kontrolü ve staj başlangıcı geçişleri (GR-30, GR-31), bekleyen bildirim olaylarının toplanması.
import { timingSafeEqual } from "node:crypto";
import { processEvents } from "@/lib/bildirim/servis";
import { runDailyTransitions } from "@/lib/gunluk";
import { todayIsoInTurkey } from "@/lib/tarih";

export const maxDuration = 300;

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function GET(request: Request): Promise<Response> {
  if (!authorized(request.headers.get("authorization"))) return new Response("Yetkisiz", { status: 401 });
  const today = todayIsoInTurkey();
  const transitions = await runDailyTransitions(today);
  const events = await processEvents();
  console.log(`[cron] ${today}: ${transitions.checked} staj incelendi, ${transitions.moved} geçiş, ${events} olay işlendi`);
  return Response.json({ today, ...transitions, events });
}
