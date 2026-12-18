# Aşama 1: Repo iskeleti

Tarih: 18.12.2026 · Geliştirme sırası adımı: 1 (CLAUDE.md, "Geliştirme sırası")

## Amaç

`apps/web` ve `services/denetim` çalışır halde olsun, boş bir sayfa Vercel'de erkenden yayına alınsın. Bu aşamada hiçbir ürün özelliği yazılmadı.

## Tasarım kararları

| Konu | Karar | Neden |
|---|---|---|
| Web kurulumu | `create-next-app` 16.5.3; TypeScript, App Router, Tailwind, ESLint, `src/` klasörü, boş şablon | CLAUDE.md'deki yığın; boş şablon gereksiz örnek dosya üretmiyor |
| Kökte `package.json` | Yok | Tek JavaScript uygulaması var; Vercel kök klasörü `apps/web` |
| Python bağımlılıkları | `pyproject.toml` (`pip install -e ".[dev]"`) | Ek araç (uv, poetry) gerektirmiyor |
| Test istemcisi | `httpx` yerine `httpx2` | Starlette 1.10 `httpx` ile uyarı veriyor ve `httpx2` öneriyor |
| Servisler arası doğrulama | `X-API-Key` başlığı, `DENETIM_API_KEY` ile sabit zamanlı karşılaştırma | CLAUDE.md: "paylaşılan bir gizli anahtarla doğrulanır" |
| Anahtar tanımlı değilse | Korumalı uç noktalar 503 döner | Yanlış yapılandırmada servis açık kalmasın |
| Docker | `python:3.12-slim`, root olmayan kullanıcı, `PORT` değişkeni (varsayılan 8000), `.dockerignore` | `.venv` ve `.env` imaja girmesin; barındırma platformu portu kendisi verebilir |
| Satır sonları | Kökte `.gitattributes`: metin LF, PDF/görsel ikili, resmî HTML `-text` | Windows'taki CRLF, Docker'daki betikleri bozmasın; resmî belge özgün baytlarıyla saklansın |
| Next.js ayarları | `cacheComponents` ve `partialPrefetching` açık (16.5 varsayılanı) | Şablonun varsayılanı; ileride veri çekme yazılırken dikkate alınacak |

## Yapılanlar

- `apps/web`: Türkçe "yapım aşamasında" ana sayfası (`lang="tr"`), `.env.example`.
- `services/denetim`: `GET /health` (açık), `require_api_key` bağımlılığı, CLAUDE.md'deki alt paketler (`kurallar`, `takvim`, `model`, `pdf`) boş olarak, `Dockerfile`, `.dockerignore`, `.env.example`.
- Kök: `.gitattributes`, `.gitignore`'a `*.egg-info/`, README'ye kurulum ve çalıştırma bölümü.

## Doğrulama

| Kontrol | Sonuç |
|---|---|
| `npm run lint` | Hatasız |
| `npm run build` | Başarılı, `/` statik üretildi |
| `next start` ile sayfa | Başlık, `lang="tr"`, Türkçe karakterler doğru |
| `pytest` | 5/5 geçti (health 1, API anahtarı 4) |
| `uvicorn --env-file` ile yerel çalıştırma | `/health` 200 |
| `docker build` ve `docker run` | İmaj 235 MB, `app` kullanıcısıyla çalışıyor, `/health` 200 |

## Karşılanan gereksinimler

- FO-05: gizli bilgiler yalnızca ortam değişkenlerinde; her iki parça için `.env.example`.
- CLAUDE.md "Servisler arası istekler paylaşılan bir gizli anahtarla doğrulanır" (altyapı hazır).

## Kalanlar

- ~~Vercel'e bağlama~~: 18.12.2026'da yapıldı. Site: https://staj-yonetim-sistemi-web.vercel.app/ (Root Directory `apps/web`, Application Preset Next.js; içe aktarma ekranında preset önce "Other" geldi, elle Next.js seçildi).
- Denetim servisinin yayın platformu seçilmedi; Dockerfile hazır.
- Prisma, Auth.js ve diğer bağımlılıklar 7. adımda eklenecek.
- Sonraki aşama: 2. adım, kural doğrulayıcıları ve ortak tanımlar.
