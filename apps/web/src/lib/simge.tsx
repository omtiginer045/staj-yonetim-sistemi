// Uygulama simgesi (GR-73, PWA): lacivert zemin üzerinde beyaz "S". Dosya yerine next/og ile kodda çizilir
// (bağımlılıksız). Sekme simgesi, Apple simgesi ve manifestin simgeleri aynı çizimi kullanır.
import { ImageResponse } from "next/og";

export const THEME_COLOR = "#17225c";

/**
 * rounded: köşeleri yuvarlatılmış (sekme ve "any" simgeleri). Yuvarlatılmamışlar tam kare dolar: Apple ve Android
 * (maskable) simgeyi kendi biçimine keser. maskable: harf, kesilmesin diye ortadaki %80'lik güvenli alanda kalır.
 */
export function iconImage(size: number, { rounded = false, maskable = false } = {}): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: THEME_COLOR,
          borderRadius: rounded ? size * 0.22 : 0,
          color: "white",
          fontSize: size * (maskable ? 0.5 : 0.66),
          fontWeight: 700,
          lineHeight: 1,
        }}
      >
        S
      </div>
    ),
    { width: size, height: size },
  );
}
