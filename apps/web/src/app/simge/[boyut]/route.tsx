// Manifestin simgeleri (GR-73): /simge/192, /simge/512, /simge/512-maskable. Derlemede bir kez üretilir.
import { iconImage } from "@/lib/simge";

const SIZES: Record<string, { size: number; maskable: boolean }> = {
  "192": { size: 192, maskable: false },
  "512": { size: 512, maskable: false },
  "512-maskable": { size: 512, maskable: true },
};

export function generateStaticParams() {
  return Object.keys(SIZES).map((boyut) => ({ boyut }));
}

export async function GET(_: Request, { params }: { params: Promise<{ boyut: string }> }) {
  const icon = SIZES[(await params).boyut];
  if (!icon) return new Response("Bulunamadı.", { status: 404 });
  return iconImage(icon.size, { rounded: !icon.maskable, maskable: icon.maskable });
}
