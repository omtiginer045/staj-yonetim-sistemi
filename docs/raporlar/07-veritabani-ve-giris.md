# Aşama 7: Veritabanı şeması, roller, giriş ve demo hesapları

Tarih: 18.12.2026 · Geliştirme sırası adımı: 7 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Web uygulamasına veritabanını, üç rolü (öğrenci, komisyon, danışman), e-posta + şifre girişini, öğrenci kaydını ve e-posta doğrulamasını, komisyonun hesap yönetimini ve demo hesaplarını eklemek. Sonraki adımların hepsi bu şemaya ve yetki katmanına dayanır.

## Kararlar (kullanıcıyla, 18.12.2026)

| Konu | Karar |
|---|---|
| Bağımlılıklar | `prisma` / `@prisma/client` / `@prisma/adapter-pg` 7.10.1 (npm'deki "latest" bir RC olduğu için kararlı sürüm), `pg`, `next-auth` 5.0.0-beta.32 (tam sürümle sabit), `nodemailer` 8.0.11 (Auth.js'in istediği aralık 7–8; 10.x değil), `@node-rs/argon2`, `zod`, `vitest`. `vitest` 5, `@types/node`'un 22+ olmasını istediği için `@types/node` 20 → 22 (yerelde Node 22). |
| Auth.js | v5 beta (App Router ve Next 16 desteği) |
| Şema kapsamı | Çekirdek tablolar şimdi; bildirim, chatbot, süreç adımları, şablonlar, gönderim kendi adımlarında |
| Yayında kayıt | Kapalı (`REGISTRATION_ENABLED=false`). Gerçek `@ogr.balikesir.edu.tr` öğrencilerinin verisi toplanmasın; yayında SMTP gerekmesin. Akış yerelde Mailpit ile gösterilir. |
| Demo verisi | Aynı veritabanında ayrı "Demo" birimi |
| Personel hesabı | Komisyon açar, kişiye "şifreni belirle" bağlantısı gider |
| Danışman seçimi | Kayıtta zorunlu; profilden değiştirilebilir |
| Yayın veritabanı | Neon (kurulum kullanıcıda, aşağıda) |
| Şifremi unuttum | Şimdi eklendi |

## Yapılanlar

### Şema (`apps/web/prisma/schema.prisma`, migration `baslangic`)

| Tablo | İçerik |
|---|---|
| `units` | Birim (FO-09); `isDemo` demo birimini ayırır |
| `users` | Rol, birim, öğrenci no, danışman (öz ilişki), şifre özeti, e-posta doğrulama zamanı, `isActive` |
| `verification_tokens` | E-posta doğrulama ve şifre belirleme; yalnızca SHA-256 özeti, son geçerlilik, kullanılma zamanı |
| `advisor_changes` | Danışman değişiklikleri (eski, yeni, değiştiren, tarih) |
| `audit_logs` | FO-04: giriş, başarısız giriş, kayıt, doğrulama, şifre, hesap ve danışman işlemleri |
| `consent_records` | FO-01, GR-14 (kullanımı 9. adımda) |
| `internships`, `status_history` | Staj kaydı ve 13 durumlu enum (CLAUDE.md "Durum akışı"), durum geçmişi |
| `documents` | Tahmin edilemez depolama anahtarı, yükleme zaman damgası (madde 21) |
| `check_items` | 25 madde (0–22, 25, 26), karar türü, kural seti sürümü (GR-82) |
| `check_results`, `check_item_results` | Denetim sonucu: model, talimat sürümleri, belge türü, madde madde sonuç (FO-10) |
| `mark_fingerprints` | Kaşe/imza dHash'leri (`known_marks`'ın kaynağı) |
| `academic_calendar`, `holidays` | `data/akademik_takvim.json`'dan seed (madde 26) |
| `settings` | Birim bazında ayarlar: başvuru dönemleri, 20 iş günü, 20 gün teslim, staj bürosu e-postası, KVKK metin sürümü |

### Giriş ve yetki

| Dosya | İçerik |
|---|---|
| `src/auth.ts` | Auth.js: `credentials` (e-posta + şifre; doğrulanmamış hesap ayrı hata kodu) ve `demo` (yalnızca `DEMO_MODE=true`, Demo birimindeki seed hesabı). JWT oturumu 8 saat. |
| `src/lib/yetki.ts` | Veri erişim katmanı. `getCurrentUser()` oturumu okur ve kullanıcıyı her istekte veritabanından yeniden okur: devre dışı bırakılan hesabın açık oturumu bir sonraki istekte düşer. Sayfalar için `requireUser(roller)`, sunucu eylemleri için `requireActionUser(roller)`. |
| `src/lib/sifre.ts`, `token.ts`, `hesap.ts` | argon2id; 32 baytlık token, veritabanında özeti; doğrulama 24, şifre belirleme 48 saat; yeni token eskisini geçersiz kılar |
| `src/lib/dogrulama.ts` | Öğrenci e-postası, öğrenci numarası (madde 1 ile aynı kural), şifre (en az 10 karakter, harf ve rakam), zod şemaları; Türkçe hata mesajları |
| `src/lib/eposta.ts` | Nodemailer; SMTP yoksa ya da gönderim başarısızsa işlem sürer, uyarı loglanır |
| `src/lib/kayit-defteri.ts` | Denetim kaydı (şifre ya da token yazılmaz) |

### Sayfalar

| Yol | İçerik |
|---|---|
| `/giris` | E-posta + şifre; doğrulanmamış hesapta "bağlantıyı yeniden gönder"; `DEMO_MODE`'da üç demo düğmesi |
| `/kayit` | Ad, üniversite e-postası, öğrenci no, danışman (zorunlu), şifre; kayıt kapalıysa bilgi notu |
| `/dogrula`, `/sifre-belirle`, `/sifremi-unuttum` | Bağlantı sayfayı açar, işlem düğmeyle yapılır (bağlantı önizleyicileri token'ı harcamasın); "şifremi unuttum" hesabın var olup olmadığını belli etmez |
| `/panel` | Girişten sonra role göre yönlendirme |
| `/ogrenci`, `/ogrenci/profil` | Stajlar (boş; 9. adım), danışman seçimi |
| `/komisyon`, `/komisyon/kullanicilar` | Rol ve durum sayıları; hesap açma ve davet, devre dışı bırakma, öğrencinin danışmanını değiştirme (loglanır). Yalnızca kendi birimi. |
| `/danisman` | Yalnızca kendi öğrencilerinin `TRANSFERRED` ve `GRADE_PENDING` stajları (ad, numara, tarihler, firma) |

### Seed ve demo

- `npm run db:seed`: birimler (BIL, DEMO), 25 kontrol maddesi, 5 akademik yıl, 25 tatil, ayarlar, ilk komisyon hesabı (`SEED_ADMIN_EMAIL`; şifre belirleme bağlantısını konsola yazar). Tekrar çalıştırılabilir; demo verisi yeniden kurulur.
- `npm run demo:reset`: Demo biriminin verisini silip yeniden kurar.
- Demo birimi: 1 komisyon üyesi, 2 danışman, 3 öğrenci; ikisinin danışmana aktarılmış stajı var. Hepsi uydurma, adresler `example.com`. Demo hesaplarının şifresi yoktur, demo biriminde e-posta gönderilmez; üst çubukta "Demo ortamı: … sahtedir" şeridi görünür.

### Yerel ortam

- Depo kökünde `docker-compose.yml`: PostgreSQL 17 ve Mailpit (http://localhost:8025).
- Seed betikleri `tsx` olmadan, Node'un tür ayıklamasıyla çalışır (`--experimental-strip-types`, `--env-file-if-exists=.env.local`). Bu yüzden Prisma istemcisi `.ts` uzantılı içe aktarmayla üretiliyor (`importFileExtension = "ts"`, `allowImportingTsExtensions`).

## Doğrulama

| Kontrol | Sonuç |
|---|---|
| `npm test` (vitest) | 33/33: e-posta alanı, öğrenci no (kural belgesi örnekleri `202313709045` doğru, `201213709045` yanlış), şifre, şemalar, token süresi, durumu ve özeti |
| `npm run lint`, `tsc --noEmit` | Hatasız |
| `npm run build` | Başarılı; `DATABASE_URL` tanımsızken de başarılı (Vercel'de veritabanı tanımlanmadan önce) |
| `db:seed` iki kez, `demo:reset` | Tekrar çalıştırılabilir |
| Tarayıcıda uçtan uca (yerel, Mailpit) | Aşağıda |

Tarayıcıda denenenler:
- Seed bağlantısıyla ilk komisyon şifresinin belirlenmesi; yanlış şifrede "E-posta ya da şifre yanlış".
- Komisyonun danışman hesabı açması ve davetin Mailpit'e düşmesi.
- Öğrenci kaydı: alan hataları (alan adı, giriş yılı, kısa şifre, şifreler farklı); doğrulanmamış hesabın girişinin engellenmesi; e-postadaki bağlantıyla doğrulama; aynı bağlantının ikinci kez kullanılamaması; öğrenci girişi.
- Rol yönlendirmesi: komisyon `/ogrenci`'ye, öğrenci `/komisyon/kullanicilar`'a giremez.
- Veritabanında devre dışı bırakılan öğrencinin açık oturumunun bir sonraki istekte düşmesi.
- Demo: danışman paneli, demo öğrencisinin danışman değiştirmesi (yalnızca Demo birimindeki danışmanlar listeleniyor), demo komisyonu.
- Mobil görünüm (375 px).
- Denetim kaydında 8 farklı eylem; düz token veritabanında yok.

### Bulunup düzeltilen hatalar

- **Form sıfırlanınca seçim kayboluyordu:** React, form eyleminden sonra alanları sıfırlar; `<select>`'in varsayılan değeri bu sırada yenilenmez. Kayıtta hata dönünce danışman seçimi kayboluyordu. `useFormAction` her sonuçta formu yeniden kuruyor.
- **Oturum okuması ön işlemeye düşüyordu:** Cache Components açıkken Auth.js'in rastgele değer üretmesi geliştirme sunucusunda hata veriyordu. `getCurrentUser()` artık `await io()` ile istek anına bırakıyor.
- **Vercel build'i kırılırdı:** Prisma istemcisi içe aktarılır aktarılmaz kuruluyordu, `DATABASE_URL` yokken build kırılıyordu. İstemci artık ilk kullanımda kuruluyor.
- **Danışman listesi build anında gömülüyordu:** Kayıt sayfasındaki liste build anında statik sayfaya gömülüyordu; yeni danışman yeniden yayına kadar görünmezdi. Okuma istek anına alındı.
- **Demo sıfırlama betiği ortamı yüklemiyordu:** `.env.local`, içe aktarmalardan sonra okunuyordu. Node bayrağıyla önce yükleniyor.
- **Demo hesaplarına davet gösteriliyordu:** Şifresi bilerek olmayan demo hesaplarında "şifre belirlenmedi" etiketi ve davet düğmesi çıkıyordu; gizlendi.

## Karşılanan gereksinimler

- CLAUDE.md "Giriş": öğrenci kaydı yalnızca `@ogr.balikesir.edu.tr` ile, e-posta doğrulaması, komisyonun açtığı komisyon ve danışman hesapları, kayıtta zorunlu danışman seçimi, komisyonun danışman değiştirmesi (loglanır), danışman panelinin kapsamı, demo hesapları.
- CLAUDE.md "Roller": üç rol, her uç noktada sunucu tarafında yetki.
- GR-51 (danışman listesi, temel hali), GR-82'nin verisi (kontrol maddeleri tablosu), GR-80'in verisi (ayarlar, takvim).
- FO-01 (rıza tablosu), FO-04 (denetim kaydı), FO-05 (gizli değerler ortamda), FO-08 (mobil), FO-09 (birim bazında ayar), FO-10 (denetim sonucu alanları).

## Yayına alma (kullanıcıda)

Canlı adresin veritabanıyla çalışması için:

1. Neon'da (neon.tech, ücretsiz katman) bir proje açın ya da Vercel projesinde Storage → Neon entegrasyonunu ekleyin.
2. Vercel → Settings → Environment Variables:
   - `DATABASE_URL`: Neon'un bağlantı adresi (havuzlu, `-pooler`'lı adres);
   - `AUTH_SECRET`: yeni üretilmiş bir değer;
   - `APP_URL`: `https://staj-yonetim-sistemi-web.vercel.app`;
   - `DEMO_MODE=true`, `REGISTRATION_ENABLED=false`.
3. Yerelden, Neon adresiyle bir kez:

   ```powershell
   $env:DATABASE_URL="<neon adresi>"; npm run db:deploy; npm run db:seed
   ```

   Yayında ilk komisyon hesabı gerekmiyorsa `SEED_ADMIN_EMAIL` boş bırakılabilir; demo hesapları yine kurulur.
4. Vercel'de yeniden yayınla. `SMTP_URL` tanımlı değilse e-posta gönderilmez; kayıt kapalı olduğu için yayında e-posta gerekmez.

## Bilinen sınırlar ve kalanlar

- **Giriş denemesi sınırı yok:** Kaba kuvvet denemelerine karşı hız sınırı ya da hesap kilitleme eklenmedi. Yayında kayıt ve şifreli hesaplar sınırlı (yalnızca demo, şifresiz); gerçek kullanıma geçmeden eklenmeli.
- **JWT oturumu:** Rol değişikliği oturumdaki role ancak yeniden girişte yansır. Yetki kontrolü rolü veritabanından değil oturumdan alır, `isActive` ise veritabanından okunur. Şu an rol değiştirme işlemi yok.
- **Öğrenci hesabı:** Komisyon öğrenci hesabını devre dışı bırakamıyor (yalnızca personel). Gerekirse 11. adımda eklenebilir.
- **Yayında demo verisi:** Demo hesaplarıyla yapılan değişiklikler kalıcıdır; `demo:reset` elle çalıştırılır. Zamanlanmış sıfırlama (Vercel Cron) ileride düşünülebilir.
- **FO-02 (saklama süresi):** Ele alınmadı.
- Sonraki adım: 8, Staj Bilgi Merkezi.
