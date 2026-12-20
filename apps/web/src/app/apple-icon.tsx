// Apple ana ekran simgesi (GR-73). iOS köşeleri kendisi yuvarlatır; kare çizilir.
import { iconImage } from "@/lib/simge";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return iconImage(180);
}
