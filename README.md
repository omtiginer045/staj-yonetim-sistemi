# Staj Yönetim Sistemi

Balıkesir Üniversitesi Bilgisayar Mühendisliği, İleri İnternet Programlama dönem projesi. Staj sürecini başvurudan danışmana aktarıma kadar tek bir web uygulamasında toplar: Staj Bilgi Merkezi, staj başvurusu ve yapay zekâ ile EK-1 evrak denetimi, komisyon onayı ve staj bürosuna toplu e-posta, staj defteri ve sicil fişi arşivi, danışmana aktarım, soru-cevap chatbot'u, bildirimler ve durum takibi.

**Teknoloji yığını:** Next.js (App Router) + TypeScript web uygulaması, Python FastAPI denetim servisi, PostgreSQL (Prisma), görsel dil modeli olarak Gemini Flash (ikinci sağlayıcı: Ollama ile yerel model).

## Canlı sürüm

- Web: https://staj-yonetim-sistemi-web.vercel.app (Vercel, `main`'den)
- Denetim servisi: https://staj-yonetim-sistemi-grru.onrender.com/health (Render, ücretsiz plan; uykudan uyanması 20–50 sn sürebilir)

Giriş sayfasındaki **"Öğrenci / Komisyon / Danışman olarak dene"** düğmeleri şifresiz demo hesaplarıyla açar. Demo ortamındaki bütün kişiler, firmalar ve belgeler sahtedir; demoda e-posta gönderilmez, öğrenci dosya yüklemez, sahte test setinden örnek seçer. Yayında öğrenci kaydı kapalıdır: gerçek öğrenci verisi toplanmaz. Site telefona uygulama olarak eklenebilir (PWA).

## Klasör yapısı

```
apps/web/                     Next.js uygulaması (TypeScript)
  prisma/                     veritabanı şeması, migration'lar, seed ve demo verisi
  src/app/                    sayfalar ve sunucu eylemleri; src/lib/ saf kurallar (birim testli)
services/denetim/             FastAPI denetim servisi (Python)
  denetim/kurallar/           ortak tanımlar + madde doğrulayıcıları (saf fonksiyonlar)
  denetim/takvim/             iş günü hesabı
  denetim/model/              VisionProvider ve sağlayıcılar (gemini; ollama sunumdan önce)
  denetim/defter/, sohbet/    defter denetimi (POST /defter) ve chatbot (POST /sohbet)
  denetim/pdf/                PDF yapı incelemesi
  tests/
data/                         akademik takvim, tatiller, Bilgi Merkezi ve chatbot kaynakları (ilk veri; veritabanı buradan doldurulur)
docs/                         kurallar, gereksinimler, kararlar, raporlar
test-data/ek1/                SAHTE EK-1 belgeleri (PDF)
test-data/ek1/etiketler.csv   her belge × her madde için beklenen doğru/yanlış
test-data/defter/, sohbet/    SAHTE staj defterleri ve chatbot değerlendirme soruları
```

## Kurulum ve çalıştırma

Gerekenler: Node.js 22, Python 3.12, Docker (isteğe bağlı). Komutlar Windows PowerShell içindir.

**Web uygulaması** (http://localhost:3000). Önce depo kökünde PostgreSQL ve Mailpit'i başlatın (Docker Desktop açık olmalı):

```powershell
docker compose up -d
```

```powershell
cd apps/web
npm install
copy .env.example .env.local
npm run db:migrate
npm run db:seed
npm run dev
```

`.env.local` içinde `AUTH_SECRET` doldurulmalı (dosyadaki komutla üretilir). `db:seed` birimleri, ayarları, kontrol maddelerini, akademik takvimi, Staj Bilgi Merkezi içeriğini (birimde yoksa), Demo birimindeki sahte hesapları ve ilk komisyon hesabını oluşturur; komisyon hesabının şifre belirleme bağlantısını konsola yazar. Gönderilen e-postalar Mailpit'te görünür: http://localhost:8025. Demo verisini sıfırlamak için `npm run demo:reset`; birim testleri için `npm test`.

**Denetim servisi** (http://localhost:8000/health):

```powershell
cd services/denetim
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
copy .env.example .env
pytest
uvicorn denetim.main:app --reload --env-file .env
```

`.env` içinde `GEMINI_API_KEY` (aistudio.google.com) ve `GEMINI_MODEL` gerekir. Test setinde değerlendirme (rapor `docs/raporlar/degerlendirme/` altına yazılır):

```powershell
python -m denetim.degerlendirme
```

**Denetim servisi Docker ile:**

```powershell
docker build -t staj-denetim services/denetim
docker run --rm -p 8000:8000 --env-file services/denetim/.env staj-denetim
```

`DENETIM_API_KEY` iki `.env` dosyasında aynı olmalıdır. Web uygulaması Vercel'de `apps/web` kök klasörüyle yayınlanır; yayın veritabanının kurulumu için bkz. [rapor 07](docs/raporlar/07-veritabani-ve-giris.md).

## Belgeler

- [EK-1 denetim kuralları](docs/denetim_kurallari.md) ([HTML sürümü](docs/denetim_kurallari.html))
- [Gereksinim dokümanı](docs/GEREKSINIMLER.md)
- [Raporlar](docs/raporlar/) (her geliştirme adımı için; değerlendirme sonuçları `docs/raporlar/degerlendirme/`)
- [Claude Code çalışma kuralları](CLAUDE.md)
