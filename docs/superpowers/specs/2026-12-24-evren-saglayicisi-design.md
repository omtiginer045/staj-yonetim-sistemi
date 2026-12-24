# 16. adım: EVREN sağlayıcısı (FO-06, kabul kriteri 8)

Durum: onaylandı ve uygulandı (24.12.2026; sonuçlar ve tasarımdan sapmalar: `docs/raporlar/16-evren-saglayicisi.md`). Kaynak: evren.ssyz.org.tr/llm-inference ve /pricing (24.12.2026).

## Amaç
Yapay zekâ sağlayıcısı yalnızca ayar değiştirilerek Gemini ile EVREN arasında geçirilebilsin; sunumda gösterilsin.

## Kapsam
- Var: EK-1 denetimi, defter ve chatbot (altı yöntemin hepsi) EVREN ile çalışır.
- Yok: Ollama (kullanıcı kararı, 24.12.2026: şimdilik yapılmayacak). `auto` modeli kullanılmaz: sonuçta hangi modelin karar verdiği kayıtlı olmalı.

## EVREN'den bilinenler
- OpenAI uyumlu API; yapısal çıktı ve görsel girdi destekli, görseller base64 gömülü.
- Görsel modeller: `qwen3-vl-30b` (belge ve çoklu görsel), `gemma-4-31b` (belge, el yazısı, konum kutusu), `deepseek-v4.1-flash`, `qwen3.8-flash-next`.
- Sınırlar: günde 25 milyon token, dakikada 500 bin, 32 eşzamanlı istek. Başlangıç 100 CR; hafta içi 09–18 fiyat iki kat.
- Kullanım şartları (sürüm 2, 22.12.2026; `GET /v1/terms/text`): işlem Türkiye'de; metinler izinsiz eğitimde kullanılmaz; güvenlik için kaydedilir, süresini Başkanlık belirler. **4(g): API'ye kişisel veri gönderilemez.** Anahtar kişiye özeldir.
- API adresi: `https://evren-llmapi.ssyz.org.tr/v1`
- Yazmayanlar: istek başına görsel sınırı, yurt dışındaki sunucudan (Render) erişim.

## Yaklaşımlar
1. **`httpx2` ile doğrudan istek (öneri).** `google-genai` ile zaten kurulu; yalnızca açık bağımlılık olarak yazılır. Tek uç nokta kullanıldığı için yeterli.
2. `openai` SDK: hazır tipler, ama yeni paket.
3. EVREN'in kendi SDK'sı: yeni paket, yalnızca EVREN'e bağlı.

## Tasarım
- `denetim/model/evren.py`: `EvrenProvider`. Talimatlar ve şemalar Gemini ile aynı; `response_format: json_schema`, düşünme kapalı. Cevap şemaya uymazsa bir kez yeniden denenir.
- Yoğunluk (429, 5xx, zaman aşımı): beklenip yeniden denenir, sonra "denetim sırada". Kredi bitmesi ayrı ve anlaşılır bir hata olarak loglanır.
- Ayarlar: `VISION_PROVIDER=evren`, `EVREN_API_KEY`, `EVREN_BASE_URL`, `EVREN_MODEL`; isteğe bağlı `EVREN_CHAT_MODEL`.
- Kutu koordinatlarının sırası modelden modele değişebilir; kaşe ve imzanın yeri buna bağlı olduğu için ayrıca ölçülür.

## Ölçüm ve model seçimi
Var olan değerlendirme komutuyla `qwen3-vl-30b` ve `gemma-4-31b`, 24 sahte belgede çalışır; Gemini raporuyla madde bazında karşılaştırılır. Tahmin: belge başına yaklaşık 0,01–0,02 CR, iki modelin tamamı 1 CR'ın altında. Kazanan `EVREN_MODEL` olur. Varsayılan Gemini kalır; canlıda geçiş, sonuçlara göre ayrı bir karardır.

## Gerçek belge kilidi (KVKK)
- Web, isteğin demo biriminden gelip gelmediğini bildirir. Demo dışı belge, sağlayıcı `REAL_DOCUMENT_PROVIDERS` listesinde değilse **modele gönderilmez**; başvuru komisyona "yapay zekâ denetimi yapılmadı, elle incele" notuyla gider. Liste varsayılan olarak boştur.
- EVREN bu listeye **yazılmamalıdır**: şartları kişisel veri gönderilmesini yasaklar. Gerçek belge için kurumla ayrı yazılı anlaşma ya da kurum içi model gerekir.
- EVREN tek başına verinin yurt içinde kalmasını sağlamaz: web (Vercel), veritabanı (Neon) ve denetim servisi (Render) yurt dışındadır. Gerçek kullanım için bunların da taşınması gerekir.

## Doğrulama
Birim testleri sahte HTTP cevaplarıyla; ardından gerçek modelle değerlendirme, bir defter, birkaç chatbot sorusu ve canlıda tek bir geçiş denemesi.
