# Başvuru ve Denetim Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Öğrenci başvurusu, evrak yükleme, denetim servisiyle EK-1 denetimi, düzeltme ve itiraz.

**Architecture:** Denetim servisine `POST /denetim`; web uygulaması dosyaları `stored_files` tablosunda saklar, denetimi `after()` ile arka planda çağırır, sonucu `check_results`'a yazar ve durumu ilerletir. Karar mantığı (gerekli evraklar, dönem, sonuçtan duruma, itiraz, GR-18 karşılaştırması) saf fonksiyonlarda ve birim testli.

**Tech Stack:** FastAPI + pytest; Next.js 16 (Cache Components, `after`), Prisma 7, zod, vitest.

**Spec:** `docs/superpowers/specs/2026-12-20-basvuru-ve-denetim-design.md`

## Global Constraints
- Yeni bağımlılık yok. Commit yok; adımlar `git add` ile hazırlanır (kullanıcı commit eder).
- Denetim servisi veritabanına yazmaz. Model kararı kuralların yerine geçmez; GR-18 farkı yalnızca uyarıdır.
- Yayındaki demo yalnızca sahte belgelerle çalışır: demo biriminde dosya yükleme kabul edilmez.
- PDF en çok 4 MB. Gemini ücretsiz katman: uçtan uca denemede en çok iki belge.
- Her sayfa `requireUser`, her eylem `requireActionUser`; öğrenci yalnızca kendi stajına, komisyon kendi birimine dokunur.

## Review Focus
1. Öğrenci başka birinin staj ya da belge kimliğini forma koyar → bulunamadı (Task 4, 5).
2. Denetim servisi yanıt vermez / 503 → başvuru `AI_CHECK`'te kalır, hata görünür, yeniden denet çalışır (Task 4).
3. Aynı başvuru iki kez gönderilir (çift tıklama) → tek denetim (Task 4: durum koşullu güncelleme).
4. Demo öğrenci gerçek dosya yüklemeye çalışır → reddedilir (Task 5).
5. EK-1A sonucu (kural seti tanımlı değil) → reddedilmez, komisyona gider (Task 3).

---

### Task 1: Denetim servisi `POST /denetim`
**Files:** Create `services/denetim/denetim/api.py`; Modify `denetim/main.py`; Test `tests/test_api.py`.
**Interfaces:** Produces `context_from_payload(payload: dict) -> CheckContext`; `report_response(report: CheckReport, provider) -> dict` (to_dict + `okunan_alanlar` + `model`); uç `POST /denetim` (multipart `belge`, `baglam`), `Depends(require_api_key)`, sağlayıcı `Depends(provider_dependency)`.
- [ ] Testler (FakeProvider, `app.dependency_overrides`): anahtarsız 401; bozuk PDF 422; `ek1_01.pdf` + belgeler.csv yükleme zamanı + takvim → 200, bütün maddeler dogru, `okunan_alanlar.baslangic == "2026-08-03"`; `ProviderBusyError` → 503; bilinen işaret listesi CheckContext'e geçer.
- [ ] Başarısız → uygula → `pytest` hepsi geçer → `git add`.

### Task 2: Şema, depolama, demo örnekleri
**Files:** Modify `apps/web/prisma/schema.prisma` (Internship: `companyCity`, `companyPhone`, `companyEmail`, `engineerName`, `engineerTitle`, `submittedAt`, `hasObjection`; Document: `checkStartedAt`, `checkError`, `sampleName`; yeni `StoredFile`, `Objection`, `DemoSample`); migration `basvuru`; Create `src/lib/depolama.ts` (`putFile(data: Uint8Array, contentType: string): Promise<string>`, `getFile(key): Promise<{data, contentType} | null>`, `newStorageKey()`); Create `prisma/demo-ornekleri.ts` (`seedDemoSamples(prisma, unitId)`: test-data/ek1/belgeler.csv + alanlar.json → `stored_files` + `demo_samples`); demo-verisi.ts çağırır, clearDemo siler.
- [ ] Migration, seed iki kez, demo:reset; 24 örnek DEMO biriminde → `git add`.

### Task 3: Saf karar mantığı
**Files:** Create `apps/web/src/lib/basvuru.ts` + test; Modify `src/lib/dogrulama.ts` + test.
**Interfaces:** `requiredDocuments(kind, paid): DocumentKind[]` (SUMMER→EK1, TERM→EK1A, paid→+EK2,EK3); `missingDocuments(required, uploadedKinds)`; `applicationWindow(s: {summer, termLastDay}, kind, todayIso): {open: boolean; text: string}`; `statusAfterCheck(r: {rulesetDefined: boolean; items: {passed}[]}): "COMMISSION_REVIEW" | "NEEDS_FIX"`; `objectionProblem(wrongItems: number[], reasons: Record<number,string>): string | null` (her yanlış maddeye en az 10 karakter gerekçe); `formMismatches(form, read): string[]` (GR-18; Türkçe büyük/küçük harf ve boşluk duyarsız); `applicationSchema` (zod).
- [ ] Testler: EK-1A (rulesetDefined false) → COMMISSION_REVIEW; bir yanlış → NEEDS_FIX; dönem 06-01…07-15 içinde/dışında; dönem içi 10/11; itiraz eksik gerekçe; GR-18 "Kurgu Yazılım A.Ş." ≈ "KURGU YAZILIM A.Ş." eşit, farklı tarih uyarı.
- [ ] Başarısız → uygula → geçer → `git add`.

### Task 4: Denetim istemcisi ve çalıştırma
**Files:** Create `apps/web/src/lib/denetim.ts` (`parseServiceResponse(json): ServiceResult` zod; `calendarPayload()`; `knownMarksFor(documentId)`; `runCheck(documentId): Promise<void>`); `src/lib/staj-durumu.ts` (`changeStatus(tx, internshipId, from: InternshipStatus[], to, actorId, note?)` koşullu güncelleme + status_history; false döner değişmezse).
- [ ] Test: `parseServiceResponse` örnek yanıtı okur, eksik alanı reddeder.
- [ ] `runCheck`: `checkStartedAt` yaz, servisi çağır (AbortSignal 280 sn), sonucu tek işlemde yaz, `statusAfterCheck` ile `AI_CHECK →` ilerlet; hata → `checkError` (503: "Denetim sırada…", diğer: "Denetim servisine ulaşılamadı…"), durum `AI_CHECK`'te kalır.
- [ ] `git add`.

### Task 5: Sayfalar ve eylemler
**Files:** Create `src/app/ogrenci/basvuru/page.tsx` + formlar; `src/app/eylemler/basvuru.ts` (`basvuruKaydet`, `belgeYukle`, `ornekSec`, `basvuruGonder`, `yenidenDenet`, `duzeltmeyeBasla`, `itirazlaGonder`); `src/app/api/belgeler/[id]/route.ts`; Modify `src/app/ogrenci/page.tsx` (başvuru kartı), `src/lib/kvkk.ts` (metin + sürüm).
- [ ] Doğrula: lint, typecheck; tarayıcıda yerel: form, KVKK, yükleme, eksik evrak engeli, demo örnek seçimi, çift gönderim, belge görüntüleme yetkisi.
- [ ] `git add`.

### Task 6: Uçtan uca, gözden geçirme, rapor
- [ ] Servisi yerelde çalıştır; demo öğrenciyle temiz bir örnek (→ COMMISSION_REVIEW) ve hatalı bir örnek (→ NEEDS_FIX, itiraz ve düzeltme akışı). En çok iki Gemini denetimi.
- [ ] Bağımsız gözden geçirme; rapor `docs/raporlar/09-basvuru-ve-denetim.md`; CLAUDE.md (9 ✅), `.env.example`'lar; `DATABASE_URL=` ile build; commit ve PR metinleri.
