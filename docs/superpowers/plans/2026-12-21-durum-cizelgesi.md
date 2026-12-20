# Durum çizelgesi ve PWA — uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Öğrenciye bütün yolu gösteren durum çizelgesi, komisyona durum dağılımı, kurulabilir PWA (GR-73) ve yayın kontrolü.

**Architecture:** Kararlar saf fonksiyonlarda (`src/lib/durum-cizelgesi.ts`, `src/lib/komisyon.ts`), birim testli; sunucu bileşenleri yalnızca okur ve çizer. PWA Next'in metadata dosyalarıyla (`manifest.ts`, `icon.tsx`) ve elle yazılmış küçük bir `public/sw.js` ile; yeni bağımlılık yok.

**Tech Stack:** Next.js 16 (App Router, Cache Components), React 19, Tailwind 4, Prisma 7, vitest; `next/og` `ImageResponse`.

**Spec:** `docs/superpowers/specs/2026-12-21-durum-cizelgesi-design.md`

## Global Constraints

- Yeni bağımlılık yok; şema değişikliği ve migration yok.
- Arayüz Türkçe; kod, değişken ve dosya adları projenin alışkanlığıyla (Türkçe dosya adları, İngilizce tanımlayıcılar).
- `src/lib` içindeki saf dosyalar birbirini `.ts` uzantısıyla içe aktarır.
- Oturum ya da veritabanı okuyan bileşen `<Suspense>` içinde (Cache Components).
- Service worker oturumlu sayfa, API, sunucu eylemi, RSC ya da belge cevabını önbelleğe **yazmaz**.
- Tahmini tarih yalnızca SGK_CHECK (başlangıç − `SGK_REMINDER_DAYS`), IN_INTERNSHIP (başlangıç), LOGBOOK_PENDING (bitiş + 1) için.
- Commit, push, PR kullanıcıda: görevler `git add` ile biter; dalda tek commit, mesajı sonunda yazılır.

## Review Focus

1. Başlangıç/bitiş tarihi boş taslak: tahmini tarihler `null`, çizelge yine çizilir (Task 1 testi).
2. Geçmişte hiç görünmeyen ara aşama (ör. yurt dışında SGK, eski kayıtlar): `done` ama tarih `null`, çökmez (Task 1 testi).
3. GRADE_PENDING durumundaki eski kayıt: TRANSFERRED gibi davranır (Task 1 testi).
4. Bir aşaması 0 olan ya da hiç stajı olmayan birim: dağılım bütün satırları 0 ile, çubuk genişliği 0 (bölme hatası yok) (Task 3 testi).
5. Çevrimdışıyken sunucu eylemi (POST) ya da RSC isteği: service worker karışmaz, tarayıcının normal hatası; sayfa gezintisinde `/cevrimdisi` (Task 4, tarayıcıda elle).

---

### Task 1: Durum çizelgesi saf fonksiyonu

**Files:**
- Create: `apps/web/src/lib/durum-cizelgesi.ts`, `apps/web/src/lib/durum-cizelgesi.test.ts`
- Modify: `apps/web/src/lib/durumlar.ts` (ipucu metinleri buraya taşınır), `apps/web/src/lib/sohbet/karar.ts` (ipuçlarını `durumlar.ts`'ten okur)

**Interfaces:**
- Produces:
  ```ts
  export type ChartInput = {
    status: InternshipStatus; abroad: boolean;
    startDate: string | null; endDate: string | null;   // YYYY-MM-DD
    approvedAt: Date | null; gradedAt: Date | null;
    history: { fromStatus: InternshipStatus | null; toStatus: InternshipStatus; createdAt: Date }[]; // eskiden yeniye
  };
  export type ChartStage = { key: InternshipStatus | "GRADED"; name: string; state: "done" | "current" | "upcoming" | "fix";
    date: string | null; estimated: boolean; note: string | null };
  export function statusChart(input: ChartInput): ChartStage[];
  // durumlar.ts
  export const STATUS_HINTS: Record<string, string>;
  ```
  `date` Türkiye günü olarak YYYY-MM-DD (`todayIsoInTurkey(createdAt)`).

- [ ] **Step 1: Testleri yaz** (`describe("durum çizelgesi")`):
  - taslak, tarihsiz: 12 aşama; DRAFT `current`; diğerleri `upcoming`; bütün `date` `null`.
  - yurt dışı: `key` listesinde SGK_CHECK yok (11 aşama).
  - yapay zekâ reddi (geçmiş DRAFT→AI_CHECK→NEEDS_FIX, durum NEEDS_FIX): DRAFT `done`, AI_CHECK `fix` notu "Düzeltme bekleniyor", COMMISSION_REVIEW `upcoming`.
  - komisyon reddi (… COMMISSION_REVIEW→NEEDS_FIX): COMMISSION_REVIEW `fix`, AI_CHECK `done`.
  - NEEDS_FIX, geçmişte kaynak yok: AI_CHECK `fix`.
  - onaylı (COMMISSION_REVIEW, `approvedAt` 2027-06-14T09:00Z): `current`, not "Komisyon onayladı (14.06.2027); staj bürosuna gönderilmesi bekleniyor."
  - tahmini tarihler (SENT_TO_OFFICE, başlangıç 2027-08-03, bitiş 2027-08-28): SGK_CHECK `2027-07-31` `estimated: true`; IN_INTERNSHIP `2027-08-03`; LOGBOOK_PENDING `2027-08-29`; LOGBOOK_REVIEW `null`.
  - `done` tarihi o duruma **son** giriş (AI_CHECK'e iki kez girilmiş: ikincinin günü).
  - defter sayfa reddi (son geçiş LOGBOOK_REVIEW→LOGBOOK_PENDING): LOGBOOK_PENDING `current`, not "Komisyon bazı sayfaları reddetti; defterin tamamını yeniden yükleyin."
  - aktarılmış, notsuz: TRANSFERRED `current` (not `STATUS_HINTS.TRANSFERRED`), GRADED `upcoming`; notlu: hepsi `done`, GRADED tarihi `gradedAt` günü. GRADE_PENDING aynı.
  - geçmişte görünmeyen ara aşama `done`, `date: null`.
- [ ] **Step 2:** `npx vitest run src/lib/durum-cizelgesi.test.ts` → FAIL (modül yok).
- [ ] **Step 3:** `STATUS_HINTS`'i `durumlar.ts`'e taşı, `karar.ts` oradan içe aktarsın; `statusChart`'ı yaz. Gün aritmetiği `takip.ts`'teki gibi UTC milisaniyeyle; `SGK_REMINDER_DAYS` `takip.ts`'ten. `current` notu: `STATUS_HINTS[status]` (onay ve sayfa reddi istisnalarıyla).
- [ ] **Step 4:** `npx vitest run` → hepsi PASS (sohbet testleri dahil).
- [ ] **Step 5:** `git add` bu dosyalar.

### Task 2: Çizelge bileşeni ve sayfalar

**Files:**
- Create: `apps/web/src/components/durum-cizelgesi.tsx`
- Modify: `apps/web/src/app/ogrenci/basvuru/page.tsx`, `apps/web/src/app/komisyon/basvurular/[id]/page.tsx`

**Interfaces:**
- Consumes: `statusChart`, `ChartInput` (Task 1).
- Produces: `export function StatusChart({ stages }: { stages: ChartStage[] })` ve sayfalar için `chartInput(internship)` yardımcısı bileşen dosyasında (Prisma `Date` başlangıç/bitişini `toISOString().slice(0, 10)` ile çevirir).

- [ ] **Step 1:** Bileşen: `<ol>`; simgeler spec §2 (✓ teal, dolu daire + "şu an", kırmızı "!", boş gri); tarih `formatDate`, tahminiyse "tahmini " öneki; `sr-only` durum metni ("tamamlandı", "şu an", "düzeltme bekleniyor", "sırada").
- [ ] **Step 2:** Öğrenci sayfası: "Durum çizelgesi" bölümü, mevcut "Zaman çizelgesi" bölümünün adı "Geçmiş" olur; komisyon inceleme sayfasında çizelge geçmişin üstünde.
- [ ] **Step 3:** `npm run typecheck` ve `npm run lint` temiz.
- [ ] **Step 4:** `git add`.

### Task 3: Komisyon durum dağılımı ve süzgeçler

**Files:**
- Modify: `apps/web/src/lib/komisyon.ts`, `apps/web/src/lib/komisyon.test.ts`, `apps/web/src/app/komisyon/page.tsx`, `apps/web/src/app/komisyon/basvurular/page.tsx` (süzgeç seçimi `REVIEW_FILTERS`'tan geliyorsa değişiklik gerekmez)

**Interfaces:**
- Produces:
  ```ts
  export type DistributionRow = { status: InternshipStatus; name: string; count: number; detail: string | null; href: string; percent: number };
  export function statusDistribution(counts: Partial<Record<InternshipStatus, number>>, extra: { approved: number; graded: number }): DistributionRow[];
  ```
  `REVIEW_FILTERS` yeni anahtarlar: `denetimde` "Yapay zekâ kontrolünde" (AI_CHECK), `buro` "Staj bürosuna gönderildi" (SENT_TO_OFFICE), `sgk` "SGK kontrolü" (SGK_CHECK), `stajda` "Stajda" (IN_INTERNSHIP), `defter-bekleniyor` "Defter ve video bekleniyor" (LOGBOOK_PENDING), `komisyonda` "Komisyon incelemesinde" (COMMISSION_REVIEW, onaylı ve onaysız); `duzeltme` yalnızca NEEDS_FIX, etiketi "Düzeltme bekleniyor".

- [ ] **Step 1: Testler:** 11 satır yol sırasıyla (AI_CHECK … TRANSFERRED; DRAFT yok); TRANSFERRED sayısı TRANSFERRED + GRADE_PENDING; detay "3 onaylı" (COMMISSION_REVIEW) ve "1 not girildi" (TRANSFERRED), 0 ise `null`; `percent` en büyük sayıya göre 0–100 tam sayı, hepsi 0 iken 0; `href` `/komisyon/basvurular?durum=<anahtar>` (AI_CHECK→`denetimde`, NEEDS_FIX→`duzeltme`, COMMISSION_REVIEW→`komisyonda`, SENT_TO_OFFICE→`buro`, SGK_CHECK→`sgk`, IN_INTERNSHIP→`stajda`, LOGBOOK_PENDING→`defter-bekleniyor`, LOGBOOK_REVIEW→`defter`, RECORD_PENDING→`sicil`, APPROVED→`aktarilacak`, TRANSFERRED→`aktarildi`); yeni süzgeçlerin `filterCondition` sonuçları; `duzeltme` artık `{ status: "NEEDS_FIX" }`.
- [ ] **Step 2:** `npx vitest run src/lib/komisyon.test.ts` → FAIL.
- [ ] **Step 3:** Uygula. Ana sayfa: `groupBy` + iki `count` (onaylı, `gradedAt` dolu aktarılmış), sayaçların altında "Durum dağılımı" kartı; her satır bağlantı, çubuk `style={{ width: percent% }}`. "Düzeltmede / denetimde" sayacı `NEEDS_FIX`+`AI_CHECK` saymaya devam eder, bağlantısı `?durum=duzeltme`.
- [ ] **Step 4:** `npx vitest run`, `npm run typecheck`, `npm run lint` temiz.
- [ ] **Step 5:** `git add`.

### Task 4: PWA (GR-73)

**Files:**
- Create: `apps/web/src/app/manifest.ts`, `apps/web/src/app/icon.tsx`, `apps/web/src/app/apple-icon.tsx`, `apps/web/src/app/simge/[boyut]/route.tsx`, `apps/web/src/lib/simge.tsx` (ortak çizim), `apps/web/src/app/cevrimdisi/page.tsx`, `apps/web/src/components/sw-kayit.tsx`, `apps/web/public/sw.js`
- Modify: `apps/web/src/app/layout.tsx`, `apps/web/next.config.ts`

**Interfaces:**
- Produces: `export function iconImage(size: number, maskable: boolean): ImageResponse` (`src/lib/simge.tsx`); `/simge/192`, `/simge/512`, `/simge/512-maskable` (başka değer 404).

- [ ] **Step 1:** Manifest değerleri spec §4 aynen (`start_url` "/panel", `theme_color` "#0f766e", `background_color` "#f8fafc", `lang` "tr"). Simge: teal zemin, beyaz kalın "S"; maskable'da içerik %80 güvenli alanda.
- [ ] **Step 2:** `sw.js`: önbellek adı `staj-v1`; `install` `/cevrimdisi`'yi önbelleğe alır ve `skipWaiting`; `activate` eski önbellekleri siler ve `clients.claim`; `fetch`: GET olmayan ya da başka kökenli istek → dokunma; `/_next/static/` ve `/simge/` → önce önbellek, yoksa ağ ve önbelleğe yaz; `request.mode === "navigate"` → ağ, hata olursa önbellekteki `/cevrimdisi`; geri kalan → dokunma.
- [ ] **Step 3:** `sw-kayit.tsx` (`"use client"`): `process.env.NODE_ENV === "production"` ve `"serviceWorker" in navigator` iken `register("/sw.js", { scope: "/", updateViaCache: "none" })`. Layout'a eklenir; `export const viewport = { themeColor: "#0f766e" }`; `metadata.appleWebApp = { title: "Staj", statusBarStyle: "default" }`.
- [ ] **Step 4:** `next.config.ts` `headers()`: `/sw.js` için `Content-Type: application/javascript; charset=utf-8`, `Cache-Control: no-cache, no-store, must-revalidate`.
- [ ] **Step 5:** `npm run typecheck`, `npm run lint`, `next build` (`DATABASE_URL` boşken) temiz; build çıktısında `/manifest.webmanifest`, `/icon`, `/apple-icon`, `/cevrimdisi` var.
- [ ] **Step 6:** Üretim sunucusunda (`next start`) tarayıcıda: manifest okunuyor, service worker etkin, simgeler 200; ağ kesilince gezinti `/cevrimdisi`'yi gösteriyor; oturumlu sayfa önbellekte yok (`caches` içeriği yalnızca `/cevrimdisi` ve statik dosyalar).
- [ ] **Step 7:** `git add`.

### Task 5: Doğrulama, belgeler

**Files:**
- Modify: `README.md`, `CLAUDE.md`
- Create: `docs/raporlar/14-durum-cizelgesi-ve-yayin.md`

- [ ] **Step 1:** Tam test: `npm run test`, `npm run lint`, `npm run typecheck`, `services/denetim` içinde `pytest` (değişmediğini doğrulamak için).
- [ ] **Step 2:** Yerel tarayıcı (demo, Gemini'ye istek yok): demo öğrenci çizelgesi (taslak, gönderilmiş); demo komisyonda dağılım kartı ve her satırın bağlantısı; bir demo başvurusunun inceleme sayfasında çizelge; 375 px görünüm; konsol ve sunucu hatası yok.
- [ ] **Step 3:** README (canlı adresler, demo, kurulum özeti, raporlar), CLAUDE.md (14 ✅, klasör yapısına yeni dosyalar, "Bildirimler"e durum çizelgesi ve PWA notu), rapor 14 (amaç, kararlar, yapılanlar, doğrulama, **yayın kontrol listesi**, kalanlar: canlı deneme merge sonrası).
- [ ] **Step 4:** `git add`; commit başlığı ve açıklaması, PR başlığı ve açıklaması kullanıcıya yazılır (`GR-71, GR-73: durum çizelgesi, durum dağılımı ve PWA`).
- [ ] **Step 5 (merge ve yayından sonra):** canlı demoda kabul kriteri 1 yürütmesi ve PWA kontrolü; sonuç ve Gemini istek sayısı rapor 14'e (ayrı küçük değişiklik).
