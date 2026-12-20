// Sekme simgesi (GR-73). Çizim src/lib/simge.tsx'te.
import { iconImage } from "@/lib/simge";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return iconImage(32, { rounded: true });
}
