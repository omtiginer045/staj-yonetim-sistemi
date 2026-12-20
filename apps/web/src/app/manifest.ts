// Web uygulaması manifesti (GR-73, PWA): telefona "uygulama olarak" kurulur. /manifest.webmanifest olarak sunulur.
import type { MetadataRoute } from "next";
import { THEME_COLOR } from "@/lib/simge";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Staj Yönetim Sistemi",
    short_name: "Staj",
    description: "Balıkesir Üniversitesi Bilgisayar Mühendisliği staj başvurusu, evrak denetimi ve takibi",
    lang: "tr",
    start_url: "/panel",
    scope: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: THEME_COLOR,
    icons: [
      { src: "/simge/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/simge/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/simge/512-maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
