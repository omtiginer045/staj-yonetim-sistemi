# Staj Bilgi Merkezi Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Girişsiz açık `/bilgi-merkezi` sayfası (17 adım, evraklar, dönemler ve duyurular, tarih hesaplayıcı, yönerge ve el kitabı) ve komisyonun bu içeriği düzenlediği `/komisyon/bilgi-merkezi` sayfası.

**Architecture:** İçerik birim bazında üç yeni tabloda (`InfoStep`, `InfoDocument`, `Announcement`) ve mevcut `settings` tablosunda. İlk veri `data/bilgi_merkezi.json`, seed BIL ve DEMO birimlerine yazar. İş günü hesabı ve adım eşlemesi saf TypeScript fonksiyonları (birim testli); hesaplayıcı istemci bileşeni, takvimi sunucudan prop olarak alır.

**Tech Stack:** Next.js 16 (App Router, Cache Components), Prisma 7, zod 4, vitest, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-20-staj-bilgi-merkezi-design.md`

## Global Constraints

- Yeni bağımlılık yok.
- Arayüz Türkçe; kod, değişken ve tablo adları İngilizce; tablolar snake_case (`@@map`).
- Oturum ya da veritabanı okuyan her bileşen `<Suspense>` içinde (Cache Components).
- Her sayfa `requireUser`, her eylem `requireActionUser(["COMMISSION"])` ile başlar; komisyon yalnızca kendi birimine dokunur; her değişiklik `audit()` ile yazılır.
- `src/lib` içindeki, seed betiklerinin de kullandığı dosyalar birbirini `.ts` uzantısıyla içe aktarır.
- Commit, push ve PR kullanıcıda: "commit" adımları yerine değişiklikler `git add` ile hazırlanır.
- 5. adımın uyarısı: "Tam 20 iş günü olmalı; eksik de fazla da kabul edilmez (denetim kuralları madde 26)." Diğer adımlar kaynaktaki metinle aynı.
- Tarihler hesapta `YYYY-MM-DD` dizgisi olarak taşınır, UTC ile hesaplanır (saat dilimi kayması olmasın).

## Review Focus

1. Hesaplayıcıya boş ya da geçersiz tarih girilir → hata yok, "geçerli bir tarih girin" iletisi. (Task 2: `planSummerInternship` geçersiz girdi testi)
2. Takvimde olmayan bir yaz (ör. 2031) → çökmez, "takvim girilmemiş" uyarısıyla bitiş yine hesaplanır. (Task 2)
3. Başlangıç pazar ya da bayram → o gün sayılmaz, atlanan günler listesinde nedeniyle görünür. (Task 2)
4. Komisyon bir durumu iki adıma birden atar ya da yapılacaklar kutusunda boş satırlar bırakır → aynı durum iki adımda olamaz hatası; boş satırlar atılır. (Task 5)
5. Evrak filtresine geçersiz sorgu parametresi (`?tur=xyz`) → filtre yok sayılır, bütün evraklar listelenir. (Task 3)

---

### Task 1: Şema, ilk veri ve seed

**Files:**
- Create: `data/bilgi_merkezi.json`
- Modify: `apps/web/prisma/schema.prisma`
- Create: `apps/web/prisma/migrations/<zaman>_bilgi_merkezi/` (`npx prisma migrate dev --name bilgi_merkezi`)
- Create: `apps/web/prisma/bilgi-merkezi-verisi.ts`
- Modify: `apps/web/prisma/seed.ts`, `apps/web/prisma/demo-verisi.ts`

**Interfaces:**
- Produces: Prisma modelleri `InfoStep { id, unitId, number Int, tag, title, description, actions String[], warnings String[], statuses InternshipStatus[], updatedAt }` (`@@unique([unitId, number])`, `@@map("info_steps")`); `InfoDocument { id, unitId, sortOrder Int, shortName, title, formCode String?, version String?, url, kinds InternshipKind[], paidOnly Boolean }` (`@@map("info_documents")`); `Announcement { id, unitId, title, body, isPublished Boolean @default(true), createdAt, updatedAt }` (`@@map("announcements")`). `Unit` ilişkileri eklenir, `onDelete: Cascade`.
- Produces: `seedInfoCenter(prisma: PrismaClient, unitId: string): Promise<{ steps: number; documents: number }>` — birimde adım yoksa JSON'daki adımları, evrakları ve duyuruları yazar; varsa dokunmaz (komisyonun düzenlemesi seed ile ezilmez). Ayarlar `kaynak.yonerge`, `kaynak.el_kitabi` (string URL) seed'in `SETTINGS`'ine eklenir.
- JSON biçimi: `{ source, steps: [{ number, tag, title, description, actions[], warnings[], statuses[] }], documents: [{ shortName, title, formCode, version, url, kinds: ["SUMMER"|"TERM"], paidOnly }], announcements: [{ title, body }], resources: { yonerge, el_kitabi } }`.

- [ ] **Step 1:** `data/bilgi_merkezi.json`: 17 adım süreç sayfasından (5. adım uyarısı Global Constraints'teki metin); durum eşlemesi spec'teki gibi (8: DRAFT, AI_CHECK, NEEDS_FIX; 9: COMMISSION_REVIEW; 10: SENT_TO_OFFICE; 11: SGK_CHECK; 12: IN_INTERNSHIP; 17: LOGBOOK_PENDING, LOGBOOK_REVIEW, RECORD_PENDING). Evraklar: EK-1 (KDYS.FR.0296, "Rev. 01 · 08.07.2026", SUMMER), EK-1A (KDYS.FR.0297, "Rev. 00 · 19.03.2025", TERM), EK-2 (KDYS.FR.0298, sürüm null, paidOnly), EK-3 (xlsx, paidOnly), zorunluluk belgesi, sicil fişi, defter kapağı, defter sayfaları (her ikisi tür). Duyuru: yaz stajı evrak teslimi 30 Ekim 2026 Cuma mesai bitimi. Kaynaklar: yönerge ve el kitabı PDF adresleri.
- [ ] **Step 2:** Şemaya modelleri ekle, `npx prisma migrate dev --name bilgi_merkezi` (yerel Docker veritabanı).
- [ ] **Step 3:** `seedInfoCenter` yaz; `seed.ts` BIL için çağırır; `seedDemo` DEMO için çağırır; `clearDemo` birimin üç tablodaki kayıtlarını siler.
- [ ] **Step 4:** `npm run db:seed` iki kez: ikinci çalıştırmada BIL içeriği değişmez; çıktı satırına `· bilgi merkezi adımı: 17` eklenir. `npm run demo:reset` çalışır.
- [ ] **Step 5:** `git add`.

### Task 2: İş günü hesabı (TypeScript)

**Files:**
- Create: `apps/web/src/lib/is-gunu.ts`, `apps/web/src/lib/is-gunu.test.ts`
- Create: `apps/web/src/lib/takvim.ts` (veritabanından `Calendar` okur)

**Interfaces:**
- Produces (`is-gunu.ts`, saf): `type Calendar = { years: { name: string; springMakeupEnd: string; nextFallStart: string | null }[]; holidays: { name: string; start: string; end: string }[] }`; `isWorkday(day: string, cal: Calendar, saturdayWork: boolean): boolean`; `countWorkdays(start, end, cal, saturdayWork): number`; `addWorkdays(start, count, cal, saturdayWork): string` (count < 1 → hata); `holidayName(day, cal): string | null`; `yearForSummer(cal, year: number)`; `planSummerInternship(input: { start: string; workdays: number; saturdayWork: boolean }, cal: Calendar): { ok: true; end: string; skipped: { date: string; reason: string }[]; warnings: string[] } | { ok: false; error: string }`.
- Produces (`takvim.ts`): `loadCalendar(): Promise<Calendar>`.

- [ ] **Step 1:** Testler: Python `tests/takvim/test_is_gunu.py`'deki bütün `count` ve `add` örnekleri aynı değerlerle (takvim `data/akademik_takvim.json`'dan `readFileSync` ile, Python `calendar_from_dict` ile aynı dönüşüm). Ek: `planSummerInternship({start:"2026-08-03",workdays:20,saturdayWork:false})` → `end "2026-08-28"`, `skipped` içinde `30 Ağustos` yok (pazar), uyarı yok; başlangıç `"2026-07-10"` → bütünleme uyarısı ("2026-07-14"ten sonra başlamalı); `"2026-08-24"`, 20 gün → bitiş güz başlangıcı `2026-09-14` ya da sonrası → güz uyarısı; `"2031-08-04"` → takvim uyarısı, `ok: true`; `"2026-08-04"` (salı) → pazartesi uyarısı; `""` ve `"2026-02-30"` → `ok: false`; `"2026-07-15"` başlangıç → `skipped` içinde bayram adıyla.
- [ ] **Step 2:** `npm test` → başarısız.
- [ ] **Step 3:** Uygula. Uyarı metinleri: "Staj {tarih} tarihinde bitiyor; güz yarıyılı {tarih} tarihinde başlıyor, staj bundan önce bitmeli." / "Bahar bütünleme sınavları {tarih} tarihinde bitiyor; staj bundan sonra başlamalı." / "{yıl} yazı için akademik takvim henüz girilmemiş; sonuç tatiller dışında takvime göre denetlenemedi." / "Özel bir durum yoksa staj pazartesi başlatılır (5. adım)."
- [ ] **Step 4:** `npm test` → geçer. `loadCalendar` yaz (`academicYear` ve `holiday` tablolarından, `toISOString().slice(0,10)`).
- [ ] **Step 5:** `git add`.

### Task 3: Bilgi Merkezi yardımcıları

**Files:**
- Create: `apps/web/src/lib/bilgi-merkezi.ts`, `apps/web/src/lib/bilgi-merkezi.test.ts`

**Interfaces:**
- Produces (saf): `stepForStatus(steps: { number: number; statuses: string[] }[], status: string | null): number | "done" | null` (APPROVED, TRANSFERRED, GRADE_PENDING → "done"; stajsız → null); `parseDocumentFilter(params: { tur?: string; ucret?: string }): { kind: "SUMMER" | "TERM" | null; paid: boolean | null }` (geçersiz değer → null); `filterDocuments<T extends { kinds: string[]; paidOnly: boolean }>(docs: T[], f): T[]` (paid false → paidOnly olanlar çıkar; kind → o türü kapsayanlar); `periodText(setting: { start: "MM-DD"; end: "MM-DD" }): string` ("1 Haziran – 15 Temmuz").
- Produces (sunucu, `"server"` yorumu): `loadInfoCenter(unitId: string)` → `{ steps, documents, announcements (yayında olanlar, yeniden eskiye), settings: { summer, termLastDay, yonerge, elKitabi, workdays } }`; `viewerUnitId(user: CurrentUser | null): Promise<string>` (girişsiz → BIL birimi).

- [ ] **Step 1:** Testler: `stepForStatus` her durum için beklenen adım; `parseDocumentFilter({tur:"xyz"})` → kind null; `filterDocuments` ücretsiz yaz → EK-1 var, EK-1A/EK-2/EK-3 yok; ücretli dönem içi → EK-1A, EK-2, EK-3 var; `periodText`.
- [ ] **Step 2:** Başarısız → uygula → geçer.
- [ ] **Step 3:** `git add`.

### Task 4: `/bilgi-merkezi` sayfası

**Files:**
- Create: `apps/web/src/app/bilgi-merkezi/page.tsx`, `surec.tsx`, `evraklar.tsx`, `hesaplayici.tsx` (`"use client"`), `kaynaklar.tsx`, `duyurular.tsx`
- Modify: `apps/web/src/components/ust-bar.tsx` (herkese "Bilgi Merkezi" bağlantısı; komisyona ayrıca "İçerik"), `apps/web/src/app/page.tsx` (ana sayfaya bağlantı)

**Interfaces:**
- Consumes: Task 2 `loadCalendar`, `planSummerInternship`; Task 3 bütün yardımcılar; `getCurrentUser`.

- [ ] **Step 1:** Sayfa: üstte bölüm bağlantıları (`#duyurular #surec #evraklar #hesaplayici #kaynaklar`). Veri okuyan her parça Suspense içinde.
- [ ] **Step 2:** Süreç: 17 kart; öğrenci için `stepForStatus` sonucuna göre o kart vurgulu ve üstte "Şu an N. adımdasın" (ya da "Staj süreciniz tamamlandı" / "Henüz başvurunuz yok"). Öğrencinin en son güncellenen stajı.
- [ ] **Step 3:** Evraklar: filtre bağlantıları `?tur=yaz|donem&ucret=evet|hayir` (JS'siz), her evrak kısa ad, ad, form kodu, sürüm (yoksa "—"), "İndir / sayfaya git" bağlantısı (`target="_blank" rel="noopener"`).
- [ ] **Step 4:** Hesaplayıcı: başlangıç (`type="date"`), cumartesi onay kutusu, iş günü (varsayılan ayardan); sonuç bitiş tarihi, atlanan günler, uyarılar; takvim sunucudan prop.
- [ ] **Step 5:** Kaynaklar: yönerge ve el kitabı `<iframe>` (`md:` üstü ekranlarda), her birinde "Yeni sekmede aç". Duyurular ve dönemler: yaz dönemi `periodText`, dönem içi "her ayın {n}'una kadar", yayındaki duyurular.
- [ ] **Step 6:** Doğrula: `npm run lint`, `npm run typecheck`, tarayıcıda girişsiz, demo öğrenci (adım işareti yok: stajı yok), 375 px genişlik.
- [ ] **Step 7:** `git add`.

### Task 5: Komisyon düzenleme sayfası

**Files:**
- Create: `apps/web/src/app/komisyon/bilgi-merkezi/page.tsx`, `formlar.tsx` (`"use client"`)
- Create: `apps/web/src/app/eylemler/bilgi-merkezi.ts`
- Modify: `apps/web/src/lib/dogrulama.ts`, `apps/web/src/lib/dogrulama.test.ts`

**Interfaces:**
- Produces (`dogrulama.ts`): `splitLines(text: string): string[]` (kırpar, boşları atar); `infoStepSchema` (`stepId`, `tag` 1–40, `title` 3–150, `description` 10–1000, `actions`/`warnings` metin → `splitLines`, `statuses` `InternshipStatus` listesi); `announcementSchema` (`id?`, `title` 3–150, `body` 3–2000); `infoSettingsSchema` (`summerStart`, `summerEnd` "MM-DD" ve takvimde var, `termLastDay` 1–28, `yonerge`, `elKitabi` https URL).
- Produces (eylemler): `adimGuncelle`, `duyuruKaydet`, `duyuruYayinDurumu`, `bilgiAyarlariGuncelle` — imza `(state: ActionState, formData: FormData) => Promise<ActionState>`; aynı durum başka bir adımda varsa hata: "{durum adı} zaten {n}. adıma bağlı."; `audit` eylem adları `bilgi.adim_guncellendi`, `bilgi.duyuru_kaydedildi`, `bilgi.duyuru_yayin`, `bilgi.ayarlar_guncellendi`.

- [ ] **Step 1:** Testler (`dogrulama.test.ts`): `splitLines("a\n\n  b  \n")` → `["a","b"]`; `infoSettingsSchema` "02-30" reddi, "06-01" kabul; `http://` URL reddi.
- [ ] **Step 2:** Başarısız → uygula → geçer.
- [ ] **Step 3:** Eylemler ve sayfa: her adım bir açılır form (`<details>`), duyuru listesi + yeni duyuru formu + yayından kaldır/yayına al, ayarlar formu. Kayıttan sonra `refresh()`.
- [ ] **Step 4:** Tarayıcıda demo komisyonla: adım düzenle → Bilgi Merkezi'nde (demo kullanıcıyla) değişiklik görünür, girişsiz görünümde (BIL) görünmez; aynı durumu iki adıma atama hatası; duyuru ekle/kaldır; `audit_logs` kayıtları.
- [ ] **Step 5:** `git add`.

### Task 6: Rapor ve belgeler

**Files:**
- Create: `docs/raporlar/08-staj-bilgi-merkezi.md`
- Modify: `CLAUDE.md` (8. adım ✅, klasör yapısına `data/bilgi_merkezi.json`), `README.md` gerekiyorsa

- [ ] **Step 1:** Rapor: yapılanlar, karşılanan GR'ler, 5. adım sapması ve nedeni, kaynak tutarsızlıkları, yayına alma (Neon'da `db:deploy` + `db:seed`), kalanlar.
- [ ] **Step 2:** `npm test`, `npm run lint`, `npm run typecheck`, `DATABASE_URL=` ile `npm run build`.
- [ ] **Step 3:** `git add`; commit ve PR metinlerini kullanıcıya ver.
