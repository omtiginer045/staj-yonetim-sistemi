# Staj Yönetim Sistemi

Balıkesir Üniversitesi Bilgisayar Mühendisliği, İleri İnternet Programlama dönem projesi. Staj sürecini başvurudan danışmana aktarıma kadar tek bir web uygulamasında toplar: Staj Bilgi Merkezi, staj başvurusu ve yapay zekâ ile EK-1 evrak denetimi, komisyon onayı ve staj bürosuna toplu e-posta, staj defteri ve sicil fişi arşivi, danışmana aktarım, soru-cevap chatbot'u, bildirimler ve durum takibi.

**Teknoloji yığını:** Next.js (App Router) + TypeScript web uygulaması, Python FastAPI denetim servisi, PostgreSQL (Prisma), görsel dil modeli olarak Gemini Flash (ikinci sağlayıcı: Ollama ile yerel model).

## Klasör yapısı

```
apps/web/                     Next.js uygulaması (TypeScript)
services/denetim/             FastAPI denetim servisi (Python)
  denetim/kurallar/           ortak tanımlar + madde doğrulayıcıları (saf fonksiyonlar)
  denetim/takvim/             iş günü hesabı
  denetim/model/              VisionProvider ve sağlayıcılar (gemini, ollama)
  denetim/pdf/                PDF yapı incelemesi
  tests/
docs/                         kurallar, gereksinimler, kararlar, raporlar
test-data/ek1/                SAHTE EK-1 belgeleri (PDF)
test-data/ek1/etiketler.csv   her belge × her madde için beklenen doğru/yanlış
```

**Kurulum ve çalıştırma:** iskelet kurulunca eklenecek.

## Belgeler

- [EK-1 denetim kuralları](docs/denetim_kurallari.md) ([HTML sürümü](docs/denetim_kurallari.html))
- [Gereksinim dokümanı](docs/GEREKSINIMLER.md)
- [Raporlar](docs/raporlar/)
- [Claude Code çalışma kuralları](CLAUDE.md)
