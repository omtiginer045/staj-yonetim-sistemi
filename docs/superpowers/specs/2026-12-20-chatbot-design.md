# 13. adım: Staj soru-cevap chatbot'u — tasarım

Tarih: 20.12.2026 · Gereksinimler: GR-60…GR-67, GR-09 (iyi olur), kabul kriteri 6 · Onay: kullanıcı, 20.12.2026 ("önerilerle onayla")

## İlke: model okur ve yazar, kod karar verir

Model her soruya yapılandırılmış bir okuma döndürür:

```json
{ "tur": "cevap | konu_disi | bilinmiyor | tarih_hesabi | basvuru_durumu",
  "cevap": "…", "kaynaklar": ["yonerge-m6", "adim-14"],
  "hesap": { "baslangic": "2026-07-15", "cumartesi": false } }
```

Gösterilecek cevabı kod seçer (`src/lib/sohbet/karar.ts`, saf ve testli):

| Tür | Kod | Gereksinim |
|---|---|---|
| `cevap` | Cevap ve kaynak bağlantıları. Önce **tarih denetimi**: cevaptaki her tarih gönderilen kaynak metinlerde ya da takvimde geçmeli; geçmeyen tarih varsa cevap gösterilmez, `bilinmiyor` gibi işlenir. Kaynak kimlikleri gönderilenlerle sınırlanır; kaynaksız cevap da `bilinmiyor`. | GR-61, GR-62 |
| `tarih_hesabi` | Model yalnızca başlangıcı ve cumartesiyi okur; bitiş, sayılmayan günler ve uyarılar `planSummerInternship` (`is-gunu.ts`) ile hesaplanır, metin şablondan. | GR-62 |
| `konu_disi` | Sabit metin. | GR-63 |
| `bilinmiyor` | "Kaynaklarda yok; komisyona ilettim." + `CHAT_UNANSWERED` (yalnızca öğrenci sorusunda). | GR-64 |
| `basvuru_durumu` | Veritabanından kurulur (durum, sıradaki adım, yanlış maddeler); öğrencinin verisi modele gitmez. | GR-67 |

## Kararlar

1. **Model çağrısı denetim servisinde:** `POST /sohbet`, `VisionProvider.answer_question()`. Chat için en çok 2 deneme; yoğunlukta 503 → "şu an yoğun", soru komisyona gitmez. Panel açılınca `/health` ile servis uyandırılır (Render).
2. **Yönerge ve el kitabı:** PDF'lerden tek seferlik çıkarılan, elle gözden geçirilen metin `data/kaynaklar/yonerge.md`, `el_kitabi.md` (resmî, kamuya açık). Seed `knowledge_chunks`'a birim bazında yazar. Bilgi Merkezi, takvim, tatiller, ayarlar ve doğrulanmış soru-cevaplar her soruda canlı okunur.
3. **Bağlam:** parçalar saf bir puanlama ile sıralanır (kök eşleşmesi), `CHAT_CONTEXT_CHARS` sınırına kadar gönderilir (varsayılan 60 000: Gemini'de bütün kaynak gider; Ollama'da küçük tutulur). Aynı kullanıcının son 30 dakikadaki son 2 sorusu ve cevabı da gider.
4. **Kullanım:** düğme her sayfada; giriş yapmış her rol sorar; komisyon ve danışmanın cevaplanamayan soruları komisyona iletilmez. Girişsiz ziyaretçiye giriş/demo çağrısı.
5. **Kota (ayar):** `sohbet.kisi_gunluk` 30, `sohbet.birim_gunluk` 500 (DEMO 200).
6. **Bildirim:** yeni enum yok; `CHAT_ANSWERED` payload'ına `sonuc` (`cevaplandi` | `dogrulandi` | `duzeltildi`) ve cevap. `CHAT_UNANSWERED` → `/komisyon/chatbot`.
7. **Ölçüm:** elle yazılmış ~20 sahte soru `test-data/sohbet/sorular.csv`, yerel betik bir kez çalıştırır, rapor `docs/raporlar/degerlendirme/`.
8. **SSS (GR-09):** komisyon doğrulanmış cevaba "SSS'de göster" der; Bilgi Merkezi'nde SSS bölümü.

Kaynak önceliği (kaynaklar çelişiyor: el kitabı "1 gün fazla olsa da olur" ve "15 gün önce", yönerge "10 gün önce"; denetim kuralları madde 26 "tam 20 iş günü", madde 21 "en az 20 gün önce"): ayarlardan üretilen **sistem kuralları** ve Bilgi Merkezi önce gelir (CLAUDE.md: denetim kuralları çeliştiğinde kazanır), sonra el kitabı, sonra yönerge. Talimat çelişkiyi bu sırayla çözer.

## Veri (migration `sohbet`)

- `knowledge_chunks`: birim, kaynak (`YONERGE` | `EL_KITABI`), referans, başlık, metin, sayfa, sıra.
- `chat_questions`: birim, kullanıcı, soru, cevap, tür (`ANSWERED`, `OFF_TOPIC`, `UNKNOWN`, `CALCULATION`, `STATUS`, `ERROR`), kaynaklar, sağlayıcı, model, istem sürümü, süre; inceleme (`PENDING`, `VERIFIED`, `CORRECTED`, `ANSWERED`, `DISMISSED`), komisyon cevabı, bilgi tabanı soru metni, `inKnowledgeBase`, `showInFaq`, inceleyen, tarih.
- KVKK: bilgi tabanına komisyonun düzenleyebildiği soru metniyle girer; panelde "kişisel bilgi yazmayın" notu.

## Ekranlar

- Sohbet paneli (`src/components/sohbet/`), layout'ta; mobilde tam ekran; kaynak etiketleri Bilgi Merkezi adımına ya da PDF sayfasına gider.
- `/komisyon/chatbot`: Cevaplanamayan, İncelenmemiş, Konu dışı, Bilgi tabanı; doğru / düzelt / cevapla / kaldır; `audit_logs`.
- `/ogrenci/sorularim`: öğrencinin soruları ve durumu.
- Demo: sabit metinli 4 örnek soru (Gemini'ye istek yok); `demo:reset` ve "başvurumu sıfırla" temizler.

## Kapsam dışı

Ollama `answer_question` (sağlayıcıyla birlikte sunumdan önce), akış hâlinde cevap, gömme ile arama. Yeni bağımlılık yok.
